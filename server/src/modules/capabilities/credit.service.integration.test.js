import mongoose from "mongoose";
import assert from "node:assert/strict";
import { before, after, beforeEach, test } from "node:test";
import { MongoMemoryReplSet } from "mongodb-memory-server";

import User from "../../../models/User.js";
import Usage from "../../../models/Usage.js";
import CreditGrant from "../../../models/CreditGrant.js";
import CreditTransaction from "../../../models/CreditTransaction.js";

import {
  reserveCredits,
  commitCredits,
  refundCredits,
  settleCredits,
} from "./credit.service.js";

let replSet;

before(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
  });

  await mongoose.connect(replSet.getUri(), {
    dbName: "googiz-credit-test",
  });

  await Promise.all([
    User.init(),
    Usage.init(),
    CreditGrant.init(),
    CreditTransaction.init(),
  ]);
});

after(async () => {
  await mongoose.disconnect();

  if (replSet) {
    await replSet.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Usage.deleteMany({}),
    CreditGrant.deleteMany({}),
    CreditTransaction.deleteMany({}),
  ]);
});

const createUser = async (balances = {}) => {
  return User.create({
    name: "GOOGIZ Test User",
    email: `test-${new mongoose.Types.ObjectId()}@example.com`,
    password: "test-password",
    ...balances,
  });
};

const createGrant = async ({
  userId,
  source,
  credits,
  expiresAt = null,
  disputeFrozen = false,
  revoked = false,
  grantKey,
}) => {
  return CreditGrant.create({
    grantKey: grantKey || `test-${new mongoose.Types.ObjectId()}`,
    userId,
    source,
    totalCredits: credits,
    remainingCredits: credits,
    expiresAt,
    status: "active",
    disputeFrozen,
    revoked,
  });
};

const reserve = (user, credits, dailyLimit = 20) =>
  reserveCredits({
    userId: user._id,
    tool: "integration-test",
    credits,
    dailyLimit,
  });

test("spends promo before monthly and topup credits", async () => {
  const user = await createUser({
    promoAiCredits: 2,
    monthlyAiCredits: 3,
    topupAiCredits: 4,
  });

  await createGrant({
    userId: user._id,
    source: "promo",
    credits: 2,
  });

  await createGrant({
    userId: user._id,
    source: "monthly",
    credits: 3,
  });

  await createGrant({
    userId: user._id,
    source: "topup",
    credits: 4,
  });

  const reservation = await reserve(user, 7);

  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });

  assert.deepEqual(
    transaction.grantAllocations.map((item) => item.source),
    ["promo", "monthly", "topup"]
  );

  const updated = await User.findById(user._id);

  assert.equal(updated.promoAiCredits, 0);
  assert.equal(updated.monthlyAiCredits, 0);
  assert.equal(updated.topupAiCredits, 2);
});

test("reservation records its original amount for future settlement", async () => {
  const user = await createUser({ promoAiCredits: 5 });

  await createGrant({
    userId: user._id,
    source: "promo",
    credits: 5,
  });

  const reservation = await reserve(user, 3);

  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });

  assert.equal(transaction.credits, 3);
  assert.equal(transaction.reservedCredits, 3);
  assert.equal(transaction.settledCredits, null);
  assert.equal(transaction.releasedCredits, 0);
  assert.equal(transaction.settlementVersion, 0);
});
test("commit succeeds once and records usage once", async () => {
  const user = await createUser({ promoAiCredits: 5 });

  await createGrant({
    userId: user._id,
    source: "promo",
    credits: 5,
  });

  const reservation = await reserve(user, 2);

  assert.equal(await commitCredits(reservation), true);
  assert.equal(await commitCredits(reservation), false);

  const updated = await User.findById(user._id);

  assert.equal(updated.reservedAiCredits, 0);
  assert.equal(updated.usageCount, 1);
  assert.equal(await Usage.countDocuments({ userId: user._id }), 1);
});

test("commit stores provider usage metadata without changing reserved credits", async () => {
  const user = await createUser({ promoAiCredits: 5 });

  await createGrant({
    userId: user._id,
    source: "promo",
    credits: 5,
  });

  const reservation = await reserve(user, 2);

  const metadata = {
    providerId: "openrouter",
    modelId: "openai/gpt-4o-mini",
    generationId: "gen-test-123",
    usageAvailable: true,
    promptTokens: 120,
    completionTokens: 80,
    totalTokens: 200,
    providerReportedCost: 0.00004,
    providerCostUnit: "USD",
  };

  assert.equal(await commitCredits(reservation, metadata), true);

  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });

  const usage = await Usage.findOne({
    userId: user._id,
    tool: "integration-test",
  });

  const updatedUser = await User.findById(user._id);

  assert.equal(transaction.status, "committed");
  assert.equal(transaction.providerId, "openrouter");
  assert.equal(transaction.modelId, "openai/gpt-4o-mini");
  assert.equal(transaction.providerUsage.usageAvailable, true);
  assert.equal(transaction.providerUsage.totalTokens, 200);
  assert.equal(transaction.providerUsage.generationId, "gen-test-123");

  assert.equal(usage.providerId, "openrouter");
  assert.equal(usage.modelId, "openai/gpt-4o-mini");
  assert.equal(usage.promptTokens, 120);
  assert.equal(usage.completionTokens, 80);
  assert.equal(usage.totalTokens, 200);
  assert.equal(usage.providerReportedCost, 0.00004);
  assert.equal(usage.providerCostUnit, "USD");
  assert.equal(usage.creditsCharged, 2);

  assert.equal(updatedUser.promoAiCredits, 3);
  assert.equal(updatedUser.reservedAiCredits, 0);
});
test("settlement charges actual credits and restores unused promo credits", async () => {
  const user = await createUser({ promoAiCredits: 5 });

  const grant = await createGrant({
    userId: user._id,
    source: "promo",
    credits: 5,
  });

  const reservation = await reserve(user, 5);

  assert.equal(await settleCredits(reservation, 2), true);
  assert.equal(await settleCredits(reservation, 2), false);

  const updatedUser = await User.findById(user._id);
  const updatedGrant = await CreditGrant.findById(grant._id);
  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });
  const usage = await Usage.findOne({ userId: user._id });

  assert.equal(updatedUser.promoAiCredits, 3);
  assert.equal(updatedUser.reservedAiCredits, 0);
  assert.equal(updatedUser.usageCount, 1);
  assert.equal(updatedGrant.remainingCredits, 3);

  assert.equal(transaction.credits, 5);
  assert.equal(transaction.reservedCredits, 5);
  assert.equal(transaction.settledCredits, 2);
  assert.equal(transaction.releasedCredits, 3);
  assert.equal(transaction.unrestorableCredits, 0);
  assert.equal(transaction.status, "committed");

  assert.equal(usage.creditsCharged, 2);
});

test("settlement restores unused credits in reverse grant allocation order", async () => {
  const user = await createUser({
    promoAiCredits: 2,
    monthlyAiCredits: 3,
  });

  const promoGrant = await createGrant({
    userId: user._id,
    source: "promo",
    credits: 2,
  });

  const monthlyGrant = await createGrant({
    userId: user._id,
    source: "monthly",
    credits: 3,
  });

  const reservation = await reserve(user, 5);

  assert.equal(await settleCredits(reservation, 3), true);

  const updatedUser = await User.findById(user._id);
  const updatedPromo = await CreditGrant.findById(promoGrant._id);
  const updatedMonthly = await CreditGrant.findById(monthlyGrant._id);

  assert.equal(updatedUser.promoAiCredits, 0);
  assert.equal(updatedUser.monthlyAiCredits, 2);
  assert.equal(updatedPromo.remainingCredits, 0);
  assert.equal(updatedMonthly.remainingCredits, 2);
});

test("settlement does not restore unused credits from an expired grant", async () => {
  const user = await createUser({ monthlyAiCredits: 5 });

  const grant = await createGrant({
    userId: user._id,
    source: "monthly",
    credits: 5,
  });

  const reservation = await reserve(user, 5);

  await CreditGrant.updateOne(
    { _id: grant._id },
    { $set: { expiresAt: new Date(Date.now() - 60_000) } }
  );

  assert.equal(await settleCredits(reservation, 2), true);

  const updatedUser = await User.findById(user._id);
  const updatedGrant = await CreditGrant.findById(grant._id);
  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });

  assert.equal(updatedUser.monthlyAiCredits, 0);
  assert.equal(updatedUser.reservedAiCredits, 0);
  assert.equal(updatedGrant.remainingCredits, 0);
  assert.equal(transaction.settledCredits, 2);
  assert.equal(transaction.releasedCredits, 0);
  assert.equal(transaction.unrestorableCredits, 3);
});

test("settlement rejects charges above reservation without changing balances", async () => {
  const user = await createUser({ promoAiCredits: 5 });

  await createGrant({
    userId: user._id,
    source: "promo",
    credits: 5,
  });

  const reservation = await reserve(user, 3);

  await assert.rejects(
    () => settleCredits(reservation, 4),
    (error) => error.code === "SETTLEMENT_EXCEEDS_RESERVATION"
  );

  const updatedUser = await User.findById(user._id);
  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });

  assert.equal(updatedUser.promoAiCredits, 2);
  assert.equal(updatedUser.reservedAiCredits, 3);
  assert.equal(transaction.status, "reserved");
});
test("refund restores grant balance and is idempotent", async () => {
  const user = await createUser({ topupAiCredits: 10 });

  const grant = await createGrant({
    userId: user._id,
    source: "topup",
    credits: 10,
  });

  const reservation = await reserve(user, 4);

  assert.equal(await refundCredits(reservation), true);
  assert.equal(await refundCredits(reservation), false);

  const updatedUser = await User.findById(user._id);
  const updatedGrant = await CreditGrant.findById(grant._id);

  assert.equal(updatedUser.topupAiCredits, 10);
  assert.equal(updatedUser.reservedAiCredits, 0);
  assert.equal(updatedUser.aiUsageToday, 0);
  assert.equal(updatedGrant.remainingCredits, 10);
});

test("insufficient credits roll back all grant and user changes", async () => {
  const user = await createUser({ promoAiCredits: 2 });

  const grant = await createGrant({
    userId: user._id,
    source: "promo",
    credits: 2,
  });

  await assert.rejects(() => reserve(user, 3));

  const updatedUser = await User.findById(user._id);
  const updatedGrant = await CreditGrant.findById(grant._id);

  assert.equal(updatedUser.promoAiCredits, 2);
  assert.equal(updatedUser.reservedAiCredits, 0);
  assert.equal(updatedGrant.remainingCredits, 2);
  assert.equal(await CreditTransaction.countDocuments(), 0);
});

test("daily AI request limit is enforced", async () => {
  const user = await createUser({ promoAiCredits: 5 });

  await createGrant({
    userId: user._id,
    source: "promo",
    credits: 5,
  });

  await reserve(user, 1, 1);

  await assert.rejects(() => reserve(user, 1, 1));

  const updated = await User.findById(user._id);

  assert.equal(updated.aiUsageToday, 1);
  assert.equal(updated.reservedAiCredits, 1);
});

test("frozen and revoked grants cannot be spent", async () => {
  const user = await createUser({
    promoAiCredits: 2,
    topupAiCredits: 2,
  });

  await createGrant({
    userId: user._id,
    source: "promo",
    credits: 2,
    disputeFrozen: true,
  });

  await createGrant({
    userId: user._id,
    source: "topup",
    credits: 2,
    revoked: true,
  });

  await assert.rejects(() => reserve(user, 1));

  const updated = await User.findById(user._id);

  assert.equal(updated.promoAiCredits, 2);
  assert.equal(updated.topupAiCredits, 2);
});

test("expired grants cannot be spent", async () => {
  const user = await createUser({ monthlyAiCredits: 3 });

  await createGrant({
    userId: user._id,
    source: "monthly",
    credits: 3,
    expiresAt: new Date(Date.now() - 60_000),
  });

  await assert.rejects(() => reserve(user, 1));

  const updated = await User.findById(user._id);

  assert.equal(updated.monthlyAiCredits, 3);
});

test("refund restores a dispute-frozen grant without unfreezing it", async () => {
  const user = await createUser({ topupAiCredits: 5 });

  const grant = await createGrant({
    userId: user._id,
    source: "topup",
    credits: 5,
  });

  const reservation = await reserve(user, 5);

  await CreditGrant.updateOne(
    { _id: grant._id },
    { $set: { disputeFrozen: true } }
  );

  assert.equal(await refundCredits(reservation), true);

  const updatedGrant = await CreditGrant.findById(grant._id);
  const updatedUser = await User.findById(user._id);

  assert.equal(updatedGrant.remainingCredits, 5);
  assert.equal(updatedGrant.disputeFrozen, true);
  assert.equal(updatedGrant.status, "active");
  assert.equal(updatedUser.topupAiCredits, 5);
});

test("refund does not restore a revoked grant allocation", async () => {
  const user = await createUser({ topupAiCredits: 5 });

  const grant = await createGrant({
    userId: user._id,
    source: "topup",
    credits: 5,
  });

  const reservation = await reserve(user, 3);

  await CreditGrant.updateOne(
    { _id: grant._id },
    { $set: { revoked: true } }
  );

  assert.equal(await refundCredits(reservation), true);

  const updatedGrant = await CreditGrant.findById(grant._id);
  const updatedUser = await User.findById(user._id);

  assert.equal(updatedGrant.remainingCredits, 2);
  assert.equal(updatedUser.topupAiCredits, 2);
  assert.equal(updatedUser.reservedAiCredits, 0);
});

test("refund does not restore an expired grant allocation", async () => {
  const user = await createUser({ monthlyAiCredits: 5 });

  const grant = await createGrant({
    userId: user._id,
    source: "monthly",
    credits: 5,
  });

  const reservation = await reserve(user, 3);

  await CreditGrant.updateOne(
    { _id: grant._id },
    { $set: { expiresAt: new Date(Date.now() - 60_000) } }
  );

  assert.equal(await refundCredits(reservation), true);

  const updatedGrant = await CreditGrant.findById(grant._id);
  const updatedUser = await User.findById(user._id);

  assert.equal(updatedGrant.remainingCredits, 2);
  assert.equal(updatedUser.monthlyAiCredits, 2);
  assert.equal(updatedUser.reservedAiCredits, 0);
});

test("legacy credits remain supported and refundable", async () => {
  const user = await createUser({ aiCredits: 4 });

  const reservation = await reserve(user, 2);

  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });

  assert.equal(transaction.legacyCredits, 2);

  assert.equal(await refundCredits(reservation), true);

  const updated = await User.findById(user._id);

  assert.equal(updated.aiCredits, 4);
  assert.equal(updated.reservedAiCredits, 0);
});


test("persists unit-based media settlement to MongoDB", async () => {
  const user = await createUser({ promoAiCredits: 20 });

  const grant = await createGrant({
    userId: user._id,
    source: "promo",
    credits: 20,
  });

  const pricingSnapshot = {
    type: "unit",
    modelId: "fal-ai/flux-schnell",
    providerId: "fal",
    unitType: "image",
    units: 2,
    pricingVersion: "2026-12-22-unit-v1",
  };

  const reservation = await reserveCredits({
    userId: user._id,
    tool: "ai-image-generation",
    credits: 10,
    dailyLimit: 20,
    pricingSnapshot,
  });

  const metadata = {
    usageAvailable: true,
    pricingType: "unit",
    providerId: "fal",
    modelId: "fal-ai/flux-schnell",
    unitType: "image",
    units: 2,
    providerCostUsd: 0.002,
    customerPriceUsd: 0.0045,
    pricingVersion: "2026-12-22-unit-v1",
  };

  assert.equal(await settleCredits(reservation, 5, metadata), true);
  assert.equal(await settleCredits(reservation, 5, metadata), false);

  const updatedUser = await User.findById(user._id);
  const updatedGrant = await CreditGrant.findById(grant._id);

  const transaction = await CreditTransaction.findOne({
    transactionId: reservation.transactionId,
  });

  const usage = await Usage.findOne({
    userId: user._id,
    tool: "ai-image-generation",
  });

  assert.ok(transaction, "Credit transaction must be persisted");
  assert.ok(usage, "Usage record must be persisted");

  assert.equal(updatedUser.promoAiCredits, 15);
  assert.equal(updatedUser.reservedAiCredits, 0);
  assert.equal(updatedUser.usageCount, 1);
  assert.equal(updatedGrant.remainingCredits, 15);

  assert.equal(transaction.status, "committed");
  assert.equal(transaction.reservedCredits, 10);
  assert.equal(transaction.settledCredits, 5);
  assert.equal(transaction.releasedCredits, 5);
  assert.equal(transaction.settlementVersion, 1);
  assert.equal(transaction.pricingVersion, "2026-12-22-unit-v1");
  assert.equal(transaction.pricingSnapshot.modelId, "fal-ai/flux-schnell");
  assert.equal(transaction.providerUsage.pricingType, "unit");
  assert.equal(transaction.providerUsage.unitType, "image");
  assert.equal(transaction.providerUsage.units, 2);

  assert.equal(usage.pricingType, "unit");
  assert.equal(usage.unitType, "image");
  assert.equal(usage.units, 2);
  assert.equal(usage.providerId, "fal");
  assert.equal(usage.modelId, "fal-ai/flux-schnell");
  assert.equal(usage.usageAvailable, true);
  assert.equal(usage.providerCostUsd, 0.002);
  assert.equal(usage.customerPriceUsd, 0.0045);
  assert.equal(usage.pricingVersion, "2026-12-22-unit-v1");
  assert.equal(usage.creditsCharged, 5);
});
