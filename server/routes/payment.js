import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import Stripe from "stripe";
import { randomUUID } from "node:crypto";
import { verifyToken } from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import CreditPurchase from "../models/CreditPurchase.js";
import CreditGrant from "../models/CreditGrant.js";
import StripeEvent from "../models/StripeEvent.js";
import { grantCredits } from "../src/modules/capabilities/credit-grants.service.js";
import {
  isProcessedStripeEvent,
  hasActiveStripeEventLease,
  buildStripeEventClaimFilter,
  buildStripeEventOwnershipFilter,
} from "../src/modules/capabilities/stripe-event-state.js";

dotenv.config();

const router = express.Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_unconfigured");

const getUserId = (req) =>
  String(req.user?._id || req.user?.id || "");

const getClientUrl = () => {
  const value = String(process.env.CLIENT_URL || "").trim().replace(/\/+$/, "");
  if (!value) return null;

  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return value;
  } catch {
    return null;
  }
};

const getSubscriptionId = (value) =>
  typeof value === "string" ? value : value?.id || null;

const getInvoiceSubscriptionId = (invoice) =>
  getSubscriptionId(invoice.subscription) ||
  getSubscriptionId(invoice.parent?.subscription_details?.subscription);

const updateUserFromSubscription = async (subscription, customerId = null) => {
  const userId = subscription.metadata?.userId;

  const filter = userId
    ? { _id: userId }
    : { stripeSubscriptionId: subscription.id };

  const status = subscription.status || "inactive";
  const active = ["active", "trialing"].includes(status);

  const update = {
    $set: {
      plan: active ? "pro" : "free",
      isPro: active,
      stripeSubscriptionId: subscription.id,
      subscriptionStatus: status,
      currentPeriodEnd: subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000)
        : null,
      cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
      ...(customerId ? { stripeCustomerId: customerId } : {}),
    },
  };

  return User.findOneAndUpdate(filter, update, { new: true });
};


// Resolve a top-up purchase using strict PaymentIntent identity.
const resolveTopupPurchaseFilter = async (paymentIntentId) => {
  if (!paymentIntentId) {
    throw new Error("PaymentIntent ID is required.");
  }

  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  if (paymentIntent.id !== paymentIntentId) {
    throw new Error("Retrieved PaymentIntent does not match the requested ID.");
  }

  const purchaseType = String(paymentIntent.metadata?.purchaseType || "").trim();
  const purchaseKey = String(paymentIntent.metadata?.purchaseKey || "").trim();

  if (purchaseType && purchaseType !== "credit_topup") {
    return null;
  }

  if (purchaseType === "credit_topup") {
    if (!purchaseKey) {
      throw new Error("Top-up PaymentIntent is missing its purchase key.");
    }

    return {
      purchaseKey,
      stripePaymentIntentId: paymentIntentId,
    };
  }

  // Legacy compatibility: accept only PaymentIntents linked to a stored top-up.
  const legacyPurchase = await CreditPurchase.findOne({
    stripePaymentIntentId: paymentIntentId,
  }).select("_id");

  return legacyPurchase
    ? { stripePaymentIntentId: paymentIntentId }
    : null;
};

// Only the matching top-up grant is affected by refunds or disputes.
const processTopupRefund = async (charge) => {
  const paymentIntentId = getSubscriptionId(charge.payment_intent);
  if (!paymentIntentId) throw new Error("Refund has no PaymentIntent.");

  const purchaseFilter = await resolveTopupPurchaseFilter(paymentIntentId);
  if (!purchaseFilter) return;

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const purchase = await CreditPurchase.findOne(purchaseFilter).session(session);
      if (!purchase) throw new Error("Refund purchase record was not found.");

      const refundedAmount = Math.max(
        Number(purchase.refundedAmount || 0),
        Number(charge.amount_refunded || 0)
      );

      purchase.refundedAmount = refundedAmount;

      if (refundedAmount < purchase.amountTotal) {
        if (refundedAmount > 0 && purchase.status !== "refunded") {
          purchase.status = "partially_refunded";
          purchase.metadata = {
            ...(purchase.metadata || {}),
            manualReviewRequired: true,
            manualReviewReason: "Partial Stripe refund requires manual credit review.",
          };
        }

        await purchase.save({ session });
        return;
      }

      purchase.status = "refunded";
      purchase.refundedAt = purchase.refundedAt || new Date();

      const grant = await CreditGrant.findOne({
        grantKey: purchase.purchaseKey,
        userId: purchase.userId,
        source: "topup",
      }).session(session);

      if (grant) {
        const remaining = Number(grant.remainingCredits || 0);

        if (remaining > 0) {
          const user = await User.findById(purchase.userId).session(session);
          if (!user) throw new Error("Top-up refund user was not found.");

          user.topupAiCredits = Math.max(
            0,
            Number(user.topupAiCredits || 0) - remaining
          );
          await user.save({ session });
        }

        grant.remainingCredits = 0;
        grant.status = "depleted";
        grant.revoked = true;
        grant.disputeFrozen = false;
        grant.disputeId = null;
        grant.updatedAt = new Date();
        await grant.save({ session });

        if (remaining < grant.totalCredits) {
          purchase.metadata = {
            ...(purchase.metadata || {}),
            manualReviewRequired: true,
            manualReviewReason: "Full refund after some purchased credits were used.",
          };
        }
      }

      if (purchase.disputeStatus === "open") {
        purchase.disputeStatus = "none";
      }
      purchase.disputeId = null;

      await purchase.save({ session });
    });
  } finally {
    await session.endSession();
  }
};

const processTopupDispute = async (dispute, outcome = "open") => {
  const paymentIntentId = getSubscriptionId(dispute.payment_intent);
  if (!paymentIntentId) throw new Error("Dispute has no PaymentIntent.");

  if (!["open", "won", "lost"].includes(outcome)) {
    throw new Error(`Unsupported dispute outcome: ${outcome}`);
  }

  const purchaseFilter = await resolveTopupPurchaseFilter(paymentIntentId);
  if (!purchaseFilter) return;

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const purchase = await CreditPurchase.findOne(purchaseFilter).session(session);
      if (!purchase) throw new Error("Dispute purchase record was not found.");

      // A fully refunded purchase is terminal; ignore later dispute events.
      if (purchase.status === "refunded") return;

      const grant = await CreditGrant.findOne({
        grantKey: purchase.purchaseKey,
        userId: purchase.userId,
        source: "topup",
      }).session(session);

      if (outcome === "open") {
        if (purchase.status === "refunded") return;

        purchase.disputeStatus = "open";
        purchase.disputeId = dispute.id;

        if (grant) {
          grant.disputeFrozen = true;
          grant.disputeId = dispute.id;
          grant.updatedAt = new Date();
          await grant.save({ session });
        }
      } else if (outcome === "won") {
        purchase.disputeStatus = "won";
        purchase.disputeId = null;

        if (grant) {
          grant.disputeFrozen = false;
          grant.disputeId = null;
          grant.status = grant.remainingCredits > 0 ? "active" : "depleted";
          grant.updatedAt = new Date();
          await grant.save({ session });
        }
      } else {
        purchase.disputeStatus = "lost";
        purchase.disputeId = null;

        if (grant) {
          const remaining = Number(grant.remainingCredits || 0);

          if (remaining > 0) {
            const user = await User.findById(purchase.userId).session(session);
            if (!user) throw new Error("Dispute user was not found.");

            user.topupAiCredits = Math.max(
              0,
              Number(user.topupAiCredits || 0) - remaining
            );
            await user.save({ session });
          }

          grant.remainingCredits = 0;
          grant.status = "depleted";
          grant.revoked = true;
          grant.disputeFrozen = false;
          grant.disputeId = null;
          grant.updatedAt = new Date();
          await grant.save({ session });
        }
      }

      await purchase.save({ session });
    });
  } finally {
    await session.endSession();
  }
};
// Authenticated checkout. The account identity comes only from the verified token.
router.post("/create-checkout-session", verifyToken, async (req, res) => {
  try {
    if (
      !process.env.STRIPE_SECRET_KEY ||
      !process.env.STRIPE_PRO_PRICE_ID ||
      !getClientUrl()
    ) {
      return res.status(503).json({
        error: "Subscription billing is not configured yet.",
        code: "BILLING_NOT_CONFIGURED",
      });
    }

    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const plan = String(req.body?.plan || "").trim().toLowerCase();
    if (plan !== "pro") {
      return res.status(400).json({ error: "Invalid plan requested." });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "Account not found." });
    }

    if (
      ["active", "trialing"].includes(user.subscriptionStatus) &&
      user.stripeSubscriptionId
    ) {
      return res.status(409).json({
        error: "An active subscription already exists.",
        code: "SUBSCRIPTION_ALREADY_ACTIVE",
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: user.stripeCustomerId || undefined,
      client_reference_id: userId,
      metadata: { userId, plan: "pro" },
      subscription_data: {
        metadata: { userId, plan: "pro" },
      },
      line_items: [{
        price: process.env.STRIPE_PRO_PRICE_ID,
        quantity: 1,
      }],
      success_url: `${getClientUrl()}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${getClientUrl()}/pricing`,
    });

    return res.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err.message);
    return res.status(500).json({
      error: "Unable to create checkout session.",
    });
  }
});


// Configurable one-time credit pack checkout.
// STRIPE_CREDIT_PACKS_JSON must contain packId, credits, amountTotal (minor units), currency.
router.post("/create-credit-checkout-session", verifyToken, async (req, res) => {
  let purchase;

  try {
    if (
      !process.env.STRIPE_SECRET_KEY ||
      !process.env.STRIPE_CREDIT_PACKS_JSON ||
      !getClientUrl()
    ) {
      return res.status(503).json({
        error: "Credit purchases are not configured.",
        code: "CREDIT_PURCHASES_NOT_CONFIGURED",
      });
    }

    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required." });
    }

    let packs;
    try {
      packs = JSON.parse(process.env.STRIPE_CREDIT_PACKS_JSON);
    } catch {
      return res.status(503).json({ error: "Credit pack configuration is invalid." });
    }

    if (!Array.isArray(packs)) {
      return res.status(503).json({ error: "Credit pack configuration must be an array." });
    }

    const packId = String(req.body?.packId || "").trim();
    const pack = packs.find((item) => item.packId === packId);

    if (
      !pack ||
      !Number.isSafeInteger(pack.credits) || pack.credits <= 0 ||
      !Number.isSafeInteger(pack.amountTotal) || pack.amountTotal <= 0 ||
      typeof pack.currency !== "string" ||
      !/^[a-z]{3}$/i.test(pack.currency)
    ) {
      return res.status(400).json({ error: "Invalid or unavailable credit pack." });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "Account not found." });
    }

    let stripeSessionCreated = false;
    const purchaseKey = `stripe:topup:${randomUUID()}`;

    purchase = await CreditPurchase.create({
      purchaseKey,
      userId,
      packId: pack.packId,
      credits: pack.credits,
      amountTotal: pack.amountTotal,
      currency: pack.currency.toLowerCase(),
      status: "pending",
      metadata: { provider: "stripe" },
    });

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      ...(user.stripeCustomerId
        ? { customer: user.stripeCustomerId }
        : { customer_creation: "always" }),
      client_reference_id: userId,
      metadata: {
        userId,
        purchaseKey,
        purchaseType: "credit_topup",
      },
      payment_intent_data: {
        metadata: {
          userId,
          purchaseKey,
          purchaseType: "credit_topup",
        },
      },
      line_items: [{
        price_data: {
          currency: pack.currency.toLowerCase(),
          unit_amount: pack.amountTotal,
          product_data: {
            name: `${pack.credits} GOOGIZ AI Credits`,
            metadata: { packId: pack.packId },
          },
        },
        quantity: 1,
      }],
      success_url: `${getClientUrl()}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${getClientUrl()}/pricing`,
    });
    stripeSessionCreated = true;

    await CreditPurchase.updateOne(
      { _id: purchase._id, status: "pending" },
      { $set: { stripeCheckoutSessionId: session.id } }
    );

    return res.json({ url: session.url });
  } catch (err) {
    if (purchase?._id && !stripeSessionCreated) {
      await CreditPurchase.updateOne(
        { _id: purchase._id, status: "pending" },
        { $set: { status: "failed" } }
      ).catch(() => {});
    }

    console.error("Credit checkout error:", err.message);
    return res.status(500).json({ error: "Unable to create credit checkout." });
  }
});
// Stripe webhook: this is the only route that changes subscription entitlement.
router.post("/webhook", async (req, res) => {
  let event;

  try {
    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      return res.status(503).send("Webhook is not configured.");
    }

    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Stripe webhook signature error:", err.message);
    return res.status(400).send("Invalid webhook signature.");
  }

  let claimedEventId = null;
  const claimToken = randomUUID();

  try {
    const now = new Date();
    const leaseUntil = new Date(now.getTime() + 5 * 60 * 1000);

    let eventRecord;
    let isNewEvent = false;

    try {
      eventRecord = await StripeEvent.create({
        eventId: event.id,
        type: event.type,
        status: "processing",
        attempts: 1,
        leaseUntil,
        claimToken,
        processedAt: null,
        lastError: null,
      });

      isNewEvent = true;
      claimedEventId = event.id;
    } catch (err) {
      if (err.code !== 11000) throw err;

      eventRecord = await StripeEvent.findOne({ eventId: event.id });

      if (!eventRecord) throw err;
    }

    // Old records with processedAt but no status are legacy successes.
    if (isProcessedStripeEvent(eventRecord)) {
      return res.json({ received: true, duplicate: true });
    }

    if (!isNewEvent) {
      const activeLease = hasActiveStripeEventLease(eventRecord, now);

      if (activeLease) {
        return res.status(409).json({
          received: false,
          retry: true,
          message: "Event is currently being processed.",
        });
      }

      const claimed = await StripeEvent.findOneAndUpdate(
        buildStripeEventClaimFilter(eventRecord, now),
        {
          $set: {
            status: "processing",
            leaseUntil,
            claimToken,
            processedAt: null,
            lastError: null,
          },
          $inc: { attempts: 1 },
        },
        { new: true }
      );

      if (!claimed) {
        return res.status(409).json({
          received: false,
          retry: true,
          message: "Event claim unavailable. Retry required.",
        });
      }

      claimedEventId = event.id;
    }

    const object = event.data.object;

    if (
      event.type === "checkout.session.completed" &&
      object.mode === "payment" &&
      object.metadata?.purchaseType === "credit_topup"
    ) {
      const purchaseKey = object.metadata?.purchaseKey;
      const paymentIntentId = getSubscriptionId(object.payment_intent);
      const checkoutUserId = object.client_reference_id || object.metadata?.userId;
      const stripeCustomerId =
        typeof object.customer === "string" ? object.customer : object.customer?.id;

      if (!purchaseKey || !checkoutUserId) {
        throw new Error("Credit checkout metadata is incomplete.");
      }

      if (object.payment_status !== "paid") {
        throw new Error("Credit checkout payment is not paid.");
      }

      const checkoutSession = await mongoose.startSession();

      try {
        await checkoutSession.withTransaction(async () => {
          const purchase = await CreditPurchase.findOne({
            purchaseKey,
            userId: checkoutUserId,
          }).session(checkoutSession);

          if (!purchase) throw new Error("Credit purchase record was not found.");

          if (
            Number(object.amount_total) !== purchase.amountTotal ||
            String(object.currency).toLowerCase() !== purchase.currency
          ) {
            throw new Error("Credit checkout payment verification failed.");
          }

          if (
            ["refunded", "canceled", "failed"].includes(purchase.status) ||
            purchase.disputeStatus === "lost"
          ) return;

          if (!["pending", "paid", "partially_refunded"].includes(purchase.status)) {
            throw new Error("Credit purchase is not eligible for confirmation.");
          }

          if (stripeCustomerId) {
            const customerUpdate = await User.updateOne(
              { _id: checkoutUserId },
              { $set: { stripeCustomerId } },
              { session: checkoutSession }
            );

            if (customerUpdate.matchedCount !== 1) {
              throw new Error("Unable to save Stripe customer for this account.");
            }
          }

          const grantResult = await grantCredits({
            grantKey: purchase.purchaseKey,
            userId: purchase.userId,
            source: "topup",
            credits: purchase.credits,
            expiresAt: null,
            metadata: {
              provider: "stripe",
              purchaseKey,
              checkoutSessionId: object.id,
              paymentIntentId
            },
            session: checkoutSession
          });

          if (purchase.disputeStatus === "open") {
            await CreditGrant.updateOne(
              { _id: grantResult.grant._id, userId: purchase.userId },
              { $set: { disputeFrozen: true, disputeId: purchase.disputeId } },
              { session: checkoutSession }
            );
          }

          const result = await CreditPurchase.updateOne(
            {
              _id: purchase._id,
              status: { $in: ["pending", "paid", "partially_refunded"] },
              disputeStatus: { $ne: "lost" }
            },
            {
              $set: {
                status: purchase.status === "partially_refunded"
                  ? "partially_refunded"
                  : "paid",
                stripeCheckoutSessionId: object.id,
                ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
                creditGrantId: grantResult.grant._id,
                grantKey: purchase.purchaseKey,
                paidAt: purchase.paidAt || new Date(),
              }
            },
            { session: checkoutSession }
          );

          if (result.matchedCount !== 1) {
            throw new Error("Credit purchase status changed before confirmation.");
          }
        });
      } finally {
        await checkoutSession.endSession();
      }
    }

    if (event.type === "checkout.session.completed") {
      if (object.mode === "subscription" && object.subscription) {
        const subscription = await stripe.subscriptions.retrieve(
          getSubscriptionId(object.subscription)
        );

        const userId = object.client_reference_id || object.metadata?.userId;
        if (userId && !subscription.metadata?.userId) {
          subscription.metadata = {
            ...subscription.metadata,
            userId,
          };
        }

        await updateUserFromSubscription(
          subscription,
          typeof object.customer === "string" ? object.customer : object.customer?.id
        );
      }
    }

    if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const subscriptionId = getSubscriptionId(object.id);

      if (!subscriptionId) {
        throw new Error("Subscription webhook is missing its subscription ID.");
      }

      // Always synchronize from Stripe's latest state, not a potentially stale event snapshot.
      const latestSubscription = await stripe.subscriptions.retrieve(subscriptionId);

      await updateUserFromSubscription(
        latestSubscription,
        typeof latestSubscription.customer === "string"
          ? latestSubscription.customer
          : latestSubscription.customer?.id
      );
    }

    if (
      event.type === "invoice.paid" ||
      event.type === "invoice.payment_failed"
    ) {
      const subscriptionId = getInvoiceSubscriptionId(object);

      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);

        const updatedUser = await updateUserFromSubscription(
          subscription,
          typeof object.customer === "string" ? object.customer : object.customer?.id
        );

        if (
          event.type === "invoice.paid" &&
          ["subscription_create", "subscription_cycle"].includes(object.billing_reason) &&
          Number(object.amount_paid) > 0
        ) {
          const monthlyCredits = Number(process.env.STRIPE_PRO_MONTHLY_CREDITS);

          if (!Number.isSafeInteger(monthlyCredits) || monthlyCredits <= 0) {
            throw new Error("STRIPE_PRO_MONTHLY_CREDITS must be configured as a positive integer.");
          }

          if (!updatedUser) {
            throw new Error("Subscription invoice user could not be identified.");
          }

          if (!subscription.current_period_end) {
            throw new Error("Subscription billing period end is missing.");
          }

          await grantCredits({
            grantKey: `stripe:invoice:${object.id}:monthly`,
            userId: updatedUser._id,
            source: "monthly",
            credits: monthlyCredits,
            expiresAt: new Date(subscription.current_period_end * 1000),
            metadata: {
              provider: "stripe",
              invoiceId: object.id,
              subscriptionId
            }
          });
        }
      }
    }

    if (event.type === "charge.refunded") {
      await processTopupRefund(object);
    }

    if (event.type === "charge.dispute.created") {
      await processTopupDispute(object, "open");
    }

    if (event.type === "charge.dispute.closed") {
      if (!["won", "lost"].includes(object.status)) {
        throw new Error(`Unexpected final Stripe dispute status: ${object.status}`);
      }
      const outcome = object.status;
      await processTopupDispute(object, outcome);
    }
    const finalizedEvent = await StripeEvent.updateOne(
      buildStripeEventOwnershipFilter(event.id, claimToken),
      {
        $set: {
          status: "processed",
          processedAt: new Date(),
          leaseUntil: null,
          lastError: null,
        },
      }
    );

    if (finalizedEvent.matchedCount !== 1) {
      throw new Error("Webhook event claim was lost before completion.");
    }

    return res.json({ received: true });
  } catch (err) {
    if (claimedEventId) {
      await StripeEvent.updateOne(
        buildStripeEventOwnershipFilter(claimedEventId, claimToken),
        {
          $set: {
            status: "failed",
            leaseUntil: null,
            lastError: String(err.message || "Unknown webhook error").slice(0, 1000),
          },
        }
      ).catch(() => {});
    }

    console.error("Stripe webhook processing error:", err.message);
    return res.status(500).json({ error: "Webhook processing failed." });
  }
});

// Stripe Customer Portal: subscription and billing self-service.
router.post("/billing-portal", verifyToken, async (req, res) => {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({
        error: "Billing is not configured.",
        code: "BILLING_NOT_CONFIGURED",
      });
    }

    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const user = await User.findById(userId).select("stripeCustomerId");
    if (!user) {
      return res.status(404).json({ error: "Account not found." });
    }

    if (!user.stripeCustomerId) {
      return res.status(409).json({
        error: "Complete a checkout first to link your Stripe customer.",
        code: "STRIPE_CUSTOMER_NOT_LINKED",
      });
    }

    const clientUrl = String(process.env.CLIENT_URL || "").replace(/\/+$/, "");
    if (!clientUrl) {
      return res.status(503).json({
        error: "Client URL is not configured.",
        code: "CLIENT_URL_NOT_CONFIGURED",
      });
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${clientUrl}/dashboard`,
    });

    return res.json({ url: portalSession.url });
  } catch (err) {
    console.error("Billing portal error:", err.message);
    return res.status(500).json({
      error: "Unable to open billing portal.",
    });
  }
});
// Authenticated ownership verification only. Webhook controls plan activation.
router.post("/verify-payment", verifyToken, async (req, res) => {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(503).json({
        success: false,
        error: "Payment verification is not configured.",
        code: "BILLING_NOT_CONFIGURED",
      });
    }

    const sessionId = String(req.body?.sessionId || "");
    if (!sessionId) {
      return res.status(400).json({ success: false, error: "No session ID." });
    }

    const userId = getUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    const sessionUserId =
      session.client_reference_id || session.metadata?.userId;

    if (String(sessionUserId || "") !== userId) {
      return res.status(403).json({
        success: false,
        error: "This checkout session does not belong to your account.",
      });
    }

    // One-time AI credit top-up verification.
    if (
      session.mode === "payment" &&
      session.metadata?.purchaseType === "credit_topup"
    ) {
      const purchase = await CreditPurchase.findOne({
        stripeCheckoutSessionId: sessionId,
        userId,
      });

      if (!purchase) {
        return res.status(404).json({
          success: false,
          error: "Credit purchase record not found.",
        });
      }

      if (["refunded", "canceled", "failed"].includes(purchase.status)) {
        return res.status(409).json({
          success: false,
          error: "This credit purchase is no longer valid.",
        });
      }

      const checkoutPaid = session.payment_status === "paid";
      const webhookConfirmed =
        purchase.status === "paid" &&
        Boolean(purchase.creditGrantId);

      return res.json({
        success: checkoutPaid && webhookConfirmed,
        purchaseType: "credit_topup",
        checkoutPaid,
        webhookConfirmed,
        pendingWebhook: checkoutPaid && !webhookConfirmed,
        paymentStatus: session.payment_status,
        purchaseStatus: purchase.status,
        credits: webhookConfirmed ? purchase.credits : 0,
      });
    }

    // Subscription checkout must match the expected Pro subscription session.
    if (
      session.mode !== "subscription" ||
      session.metadata?.plan !== "pro" ||
      !session.subscription
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid subscription checkout session.",
      });
    }

    const user = await User.findById(userId).select(
      "plan subscriptionStatus stripeSubscriptionId currentPeriodEnd cancelAtPeriodEnd"
    );
    if (!user) {
      return res.status(404).json({ success: false, error: "Account not found." });
    }

    const sessionSubscriptionId =
      typeof session.subscription === "string"
        ? session.subscription
        : session.subscription.id;

    const checkoutPaid = session.payment_status === "paid";
    const subscriptionMatches =
      Boolean(user.stripeSubscriptionId) &&
      user.stripeSubscriptionId === sessionSubscriptionId;

    const webhookConfirmed =
      subscriptionMatches &&
      ["active", "trialing"].includes(user.subscriptionStatus);

    return res.json({
      success: checkoutPaid && webhookConfirmed,
      checkoutPaid,
      webhookConfirmed,
      paymentStatus: session.payment_status,
      subscriptionStatus: user.subscriptionStatus,
      pendingWebhook: checkoutPaid && !webhookConfirmed,
      user,
      plan: user.plan,
    });
  } catch (err) {
    console.error("Payment verification error:", err.message);
    return res.status(500).json({
      success: false,
      error: "Unable to verify payment session.",
    });
  }
});

export default router;
