import mongoose from "mongoose";
import { randomUUID } from "crypto";
import User from "../../../models/User.js";
import Usage from "../../../models/Usage.js";
import CreditTransaction from "../../../models/CreditTransaction.js";
import CreditGrant from "../../../models/CreditGrant.js";
import {
  isGrantSpendable,
  canRestoreGrantAllocation
} from "./credit-grant-policy.js";

const todayKey = () => new Date().toISOString().slice(0, 10);

const fields = {
  promo: "promoAiCredits",
  monthly: "monthlyAiCredits",
  topup: "topupAiCredits",
  legacy: "aiCredits"
};

const fail = (message, status, code) => {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
};

const runTransaction = async (callback) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await callback(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

export const reserveCredits = async ({
  userId, tool, credits, dailyLimit, pricingSnapshot = null
}) => {
  if (!userId) {
    throw new Error("A user ID is required.");
  }

  if (typeof tool !== "string" || !tool.trim()) {
    throw new Error("A valid tool identifier is required.");
  }

  if (!Number.isSafeInteger(credits) || credits <= 0) {
    throw new Error("Credit amount must be a positive integer.");
  }

  if (!Number.isSafeInteger(dailyLimit) || dailyLimit <= 0) {
    throw new Error("Invalid daily AI limit.");
  }

  const transactionId = randomUUID();
  const usageDate = todayKey();

  return runTransaction(async (session) => {
    const user = await User.findById(userId).session(session);
    if (!user) throw new Error("User account not found.");

    const usedToday = user.aiUsageDate === usageDate
      ? Number(user.aiUsageToday || 0) : 0;

    if (usedToday >= dailyLimit) {
      throw fail("Daily AI usage limit reached.", 429,
        "AI_DAILY_LIMIT_REACHED");
    }

    const now = new Date();
    let remaining = credits;
    const allocations = [];
    const taken = { promo: 0, monthly: 0, topup: 0, legacy: 0 };

    for (const source of ["promo", "monthly", "topup"]) {
      if (remaining === 0) break;

      const grants = await CreditGrant.find({
        userId,
        source,
        status: "active",
        disputeFrozen: { $ne: true },
        revoked: { $ne: true },
        remainingCredits: { $gt: 0 },
        $or: [
          { expiresAt: null },
          { expiresAt: { $gt: now } }
        ]
      }).sort({ expiresAt: 1, createdAt: 1, _id: 1 })
        .session(session);

      for (const grant of grants) {
        if (remaining === 0) break;
        if (!isGrantSpendable(grant, now)) continue;

        const amount = Math.min(remaining, grant.remainingCredits);

        grant.remainingCredits -= amount;
        if (grant.remainingCredits === 0) grant.status = "depleted";
        grant.updatedAt = now;
        await grant.save({ session });

        allocations.push({ grantId: grant._id, source, credits: amount });
        taken[source] += amount;
        remaining -= amount;
      }
    }

    taken.legacy = Math.min(remaining, Number(user.aiCredits || 0));
    remaining -= taken.legacy;

    if (remaining > 0) {
      throw fail("Insufficient available AI credits.", 402,
        "INSUFFICIENT_CREDITS");
    }

    for (const [source, amount] of Object.entries(taken)) {
      const field = fields[source];
      if (Number(user[field] || 0) < amount) {
        throw new Error("Credit ledger balance mismatch.");
      }
      user[field] = Number(user[field] || 0) - amount;
    }

    user.reservedAiCredits = Number(user.reservedAiCredits || 0) + credits;
    user.aiUsageDate = usageDate;
    user.aiUsageToday = usedToday + 1;
    user.lastUsageDate = now;
    user.creditReservationSnapshot = null;

    await user.save({ session });

    await CreditTransaction.create([{
      transactionId, userId, tool, credits, usageDate,
      reservedCredits: credits,
      pricingVersion: pricingSnapshot?.pricingVersion ?? null,
      pricingSnapshot: pricingSnapshot ?? null,
      settledCredits: null,
      releasedCredits: 0,
      settlementVersion: 0,
      promoCredits: taken.promo,
      monthlyCredits: taken.monthly,
      topupCredits: taken.topup,
      legacyCredits: taken.legacy,
      grantAllocations: allocations,
      grantLedgerVersion: 1,
      status: "reserved"
    }], { session });

    return { transactionId, userId, tool, credits, usageDate, pricingVersion: pricingSnapshot?.pricingVersion ?? null };
  });
};

export const commitCredits = async (reservation, metadata = {}) => {
  if (!reservation?.transactionId) {
    throw new Error("Invalid credit reservation.");
  }

  const safeInteger = (value) =>
    Number.isSafeInteger(value) && value >= 0 ? value : null;

  const safeCost = (value) =>
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
      ? value
      : null;

  const providerId =
    typeof metadata.providerId === "string"
      ? metadata.providerId.slice(0, 80)
      : null;

  const modelId =
    typeof metadata.modelId === "string"
      ? metadata.modelId.slice(0, 160)
      : null;

  const generationId =
    typeof metadata.generationId === "string"
      ? metadata.generationId.slice(0, 160)
      : null;

  const promptTokens = safeInteger(metadata.promptTokens);
  const completionTokens = safeInteger(metadata.completionTokens);
  const totalTokens = safeInteger(metadata.totalTokens);

  const providerReportedCost = safeCost(metadata.providerReportedCost);

  const providerCostUnit =
    metadata.providerCostUnit === "USD"
      ? "USD"
      : null;

  const usageAvailable =
    metadata.usageAvailable === true &&
    promptTokens !== null &&
    completionTokens !== null &&
    totalTokens !== null;

  const providerUsage = {
    usageAvailable,
    promptTokens,
    completionTokens,
    totalTokens,
    providerReportedCost,
    providerCostUnit,
    generationId
  };

  return runTransaction(async (session) => {
    const transaction = await CreditTransaction.findOneAndUpdate(
      {
        transactionId: reservation.transactionId,
        status: "reserved"
      },
      {
        $set: {
          status: "committed",
          completedAt: new Date(),
          providerId,
          modelId,
          providerUsage,
          usageCapturedAt: usageAvailable ? new Date() : null
        }
      },
      { new: true, session }
    );

    if (!transaction) return false;

    const user = await User.findById(transaction.userId).session(session);

    if (!user) {
      throw new Error("User account missing during credit commit.");
    }

    user.reservedAiCredits = Math.max(
      0,
      Number(user.reservedAiCredits || 0) - transaction.credits
    );

    user.usageCount = Number(user.usageCount || 0) + 1;

    await user.save({ session });

    await Usage.create([{
      userId: transaction.userId,
      tool: transaction.tool,
      date: new Date(),
      providerId,
      modelId,
      usageAvailable,
      promptTokens,
      completionTokens,
      totalTokens,
      providerReportedCost,
      providerCostUnit,
      generationId,
      creditsCharged: transaction.credits
    }], { session });

    return true;
  });
};
export const settleCredits = async (
  reservation,
  settledCredits,
  metadata = {}
) => {
  if (!reservation?.transactionId) {
    throw new Error("Invalid credit reservation.");
  }

  if (!Number.isSafeInteger(settledCredits) || settledCredits < 0) {
    throw new Error("Settled credits must be a non-negative safe integer.");
  }

  const safeInteger = (value) =>
    Number.isSafeInteger(value) && value >= 0 ? value : null;

  const safeCost = (value) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0
      ? value
      : null;

  const providerId =
    typeof metadata.providerId === "string"
      ? metadata.providerId.slice(0, 80)
      : null;

  const modelId =
    typeof metadata.modelId === "string"
      ? metadata.modelId.slice(0, 160)
      : null;

  const generationId =
    typeof metadata.generationId === "string"
      ? metadata.generationId.slice(0, 160)
      : null;

  const promptTokens = safeInteger(metadata.promptTokens);
  const completionTokens = safeInteger(metadata.completionTokens);
  const totalTokens = safeInteger(metadata.totalTokens);

  const providerReportedCost = safeCost(metadata.providerReportedCost);
  const providerCostUsd = safeCost(metadata.providerCostUsd);
  const customerPriceUsd = safeCost(metadata.customerPriceUsd);
  const pricingVersion = typeof metadata.pricingVersion === "string"
    ? metadata.pricingVersion.slice(0, 100)
    : null;
  const pricingSnapshot =
    metadata.pricingSnapshot &&
    typeof metadata.pricingSnapshot === "object" &&
    !Array.isArray(metadata.pricingSnapshot)
      ? metadata.pricingSnapshot
      : null;

  const providerCostUnit =
    metadata.providerCostUnit === "USD" ? "USD" : null;

  const pricingType = metadata.pricingType === "unit" ? "unit" : "token";
  const unitType =
    typeof metadata.unitType === "string" && metadata.unitType.length <= 40
      ? metadata.unitType
      : null;
  const units =
    typeof metadata.units === "number" &&
    Number.isFinite(metadata.units) &&
    metadata.units > 0
      ? metadata.units
      : null;

  const tokenUsageValid =
    promptTokens !== null &&
    completionTokens !== null &&
    totalTokens !== null;

  const unitUsageValid =
    pricingType === "unit" &&
    unitType !== null &&
    units !== null;

  const usageAvailable =
    metadata.usageAvailable === true &&
    (tokenUsageValid || unitUsageValid);

  const providerUsage = {
    usageAvailable,
    pricingType,
    unitType,
    units,
    promptTokens,
    completionTokens,
    totalTokens,
    providerReportedCost,
    providerCostUnit,
    providerCostUsd,
    customerPriceUsd,
    pricingVersion,
    generationId
  };

  return runTransaction(async (session) => {
    const transaction = await CreditTransaction.findOne({
      transactionId: reservation.transactionId,
      status: "reserved"
    }).session(session);

    if (!transaction) return false;

    const reservedCredits = Number(
      transaction.reservedCredits ?? transaction.credits
    );

    if (
      !Number.isSafeInteger(reservedCredits) ||
      reservedCredits <= 0 ||
      settledCredits > reservedCredits
    ) {
      throw fail(
        "Final credit charge exceeds the reserved amount.",
        409,
        "SETTLEMENT_EXCEEDS_RESERVATION"
      );
    }

    const user = await User.findById(transaction.userId).session(session);

    if (!user) {
      throw new Error("User account missing during credit settlement.");
    }

    let releaseRemaining = reservedCredits - settledCredits;
    let releasedCredits = 0;
    let unrestorableCredits = 0;
    const now = new Date();

    // Legacy credits were consumed last, so restore them first.
    const legacyRestore = Math.min(
      releaseRemaining,
      Number(transaction.legacyCredits || 0)
    );

    if (legacyRestore > 0) {
      user.aiCredits = Number(user.aiCredits || 0) + legacyRestore;
      releaseRemaining -= legacyRestore;
      releasedCredits += legacyRestore;
    }

    if (transaction.grantLedgerVersion === 1) {
      // Reverse the original grant-spending order.
      const allocations = [...(transaction.grantAllocations || [])].reverse();

      for (const allocation of allocations) {
        if (releaseRemaining <= 0) break;

        const amount = Math.min(
          releaseRemaining,
          Number(allocation.credits || 0)
        );

        if (amount <= 0) continue;

        const grant = await CreditGrant.findOne({
          _id: allocation.grantId,
          userId: transaction.userId,
          source: allocation.source
        }).session(session);

        if (!grant) {
          throw new Error("Settlement grant not found.");
        }

        releaseRemaining -= amount;

        if (!canRestoreGrantAllocation(grant, now)) {
          unrestorableCredits += amount;
          continue;
        }

        if (grant.remainingCredits + amount > grant.totalCredits) {
          throw new Error("Settlement refund exceeds original grant.");
        }

        grant.remainingCredits += amount;
        grant.status =
          grant.remainingCredits > 0 ? "active" : "depleted";
        grant.updatedAt = now;

        await grant.save({ session });

        const field = fields[allocation.source];
        user[field] = Number(user[field] || 0) + amount;
        releasedCredits += amount;
      }
    } else {
      // Backward-compatible path for transactions created by the old ledger.
      for (const [source, fieldName] of [
        ["topup", "topupCredits"],
        ["monthly", "monthlyCredits"],
        ["promo", "promoCredits"]
      ]) {
        if (releaseRemaining <= 0) break;

        const available = Number(transaction[fieldName] || 0);
        const amount = Math.min(releaseRemaining, available);

        if (amount <= 0) continue;

        const userField = fields[source];
        user[userField] = Number(user[userField] || 0) + amount;

        releaseRemaining -= amount;
        releasedCredits += amount;
      }
    }

    if (releaseRemaining !== 0) {
      throw new Error("Settlement allocation does not match reservation.");
    }

    user.reservedAiCredits = Math.max(
      0,
      Number(user.reservedAiCredits || 0) - reservedCredits
    );

    user.usageCount = Number(user.usageCount || 0) + 1;

    await user.save({ session });

    const updated = await CreditTransaction.updateOne(
      {
        _id: transaction._id,
        status: "reserved"
      },
      {
        $set: {
          status: "committed",
          completedAt: now,
          reservedCredits,
          settledCredits,
          releasedCredits,
          unrestorableCredits,
          settlementVersion: 1,
          pricingVersion: pricingVersion ?? transaction.pricingVersion ?? null,
          pricingSnapshot: pricingSnapshot ?? transaction.pricingSnapshot ?? null,
          providerCostUsd,
          customerPriceUsd,
          providerId,
          modelId,
          providerUsage,
          usageCapturedAt: usageAvailable ? now : null
        }
      },
      { session }
    );

    if (updated.modifiedCount !== 1) {
      throw new Error("Credit settlement state changed unexpectedly.");
    }

    await Usage.create([{
      userId: transaction.userId,
      tool: transaction.tool,
      date: now,
      providerId,
      modelId,
      usageAvailable,
      promptTokens,
      completionTokens,
      totalTokens,
      providerReportedCost,
      providerCostUnit,
      providerCostUsd,
      customerPriceUsd,
      pricingVersion: pricingVersion ?? transaction.pricingVersion ?? null,
      pricingType,
      unitType,
      units,
      generationId,
      creditsCharged: settledCredits
    }], { session });

    return true;
  });
};
export const refundCredits = async (reservation) => {
  if (!reservation?.transactionId) return false;

  return runTransaction(async (session) => {
    const transaction = await CreditTransaction.findOneAndUpdate(
      { transactionId: reservation.transactionId, status: "reserved" },
      { $set: { status: "refunded", completedAt: new Date() } },
      { new: true, session }
    );

    if (!transaction) return false;

    const user = await User.findById(transaction.userId).session(session);
    if (!user) throw new Error("User account missing during credit refund.");

    if (transaction.grantLedgerVersion === 1) {
      const now = new Date();

      for (const allocation of transaction.grantAllocations || []) {
        const grant = await CreditGrant.findOne({
          _id: allocation.grantId,
          userId: transaction.userId,
          source: allocation.source
        }).session(session);

        if (!grant) throw new Error("Refund grant not found.");

        if (!canRestoreGrantAllocation(grant, now)) {
          continue;
        }

        grant.remainingCredits += allocation.credits;
        if (grant.remainingCredits > grant.totalCredits) {
          throw new Error("Refund exceeds original grant.");
        }

        grant.status = grant.remainingCredits > 0 ? "active" : "depleted";
        // Preserve dispute freeze when restoring a reserved usage allocation.
        grant.updatedAt = now;
        await grant.save({ session });

        const field = fields[allocation.source];
        user[field] = Number(user[field] || 0) + allocation.credits;
      }

      user.aiCredits =
        Number(user.aiCredits || 0) + Number(transaction.legacyCredits || 0);
    } else {
      user.monthlyAiCredits =
        Number(user.monthlyAiCredits || 0) + Number(transaction.monthlyCredits || 0);
      user.topupAiCredits =
        Number(user.topupAiCredits || 0) + Number(transaction.topupCredits || 0);
      user.aiCredits =
        Number(user.aiCredits || 0) + Number(transaction.legacyCredits || 0);
    }

    user.reservedAiCredits = Math.max(
      0, Number(user.reservedAiCredits || 0) - transaction.credits
    );

    if (user.aiUsageDate === transaction.usageDate) {
      user.aiUsageToday = Math.max(0, Number(user.aiUsageToday || 0) - 1);
    }

    await user.save({ session });
    return true;
  });
};
