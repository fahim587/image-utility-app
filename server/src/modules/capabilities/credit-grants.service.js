import mongoose from "mongoose";
import User from "../../../models/User.js";
import CreditGrant from "../../../models/CreditGrant.js";

const BALANCE_FIELDS = Object.freeze({
  monthly: "monthlyAiCredits",
  topup: "topupAiCredits",
  promo: "promoAiCredits"
});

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

const normalizeExpiry = (value) => {
  if (value == null) return null;

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid credit grant expiry date.");
  }

  return date;
};

const sameExpiry = (a, b) => {
  const first = a ? new Date(a).getTime() : null;
  const second = b ? new Date(b).getTime() : null;

  return first === second;
};

const validateGrant = ({ grantKey, userId, source, credits, expiresAt }) => {
  if (typeof grantKey !== "string" || !grantKey.trim()) {
    throw new Error("A unique grant key is required.");
  }

  if (!userId) {
    throw new Error("A user ID is required.");
  }

  if (!Object.hasOwn(BALANCE_FIELDS, source)) {
    throw new Error("Invalid credit grant source.");
  }

  if (!Number.isSafeInteger(credits) || credits <= 0) {
    throw new Error("Grant credits must be a positive integer.");
  }

  if (source === "topup" && expiresAt != null) {
    throw new Error("Purchased top-up credits must not expire.");
  }

  if (
    (source === "monthly" || source === "promo") &&
    (!expiresAt || normalizeExpiry(expiresAt).getTime() <= Date.now())
  ) {
    throw new Error("This credit grant requires a future expiry date.");
  }
};

const matchesGrant = (existing, {
  userId,
  source,
  credits,
  expiresAt
}) => {
  return (
    String(existing.userId) === String(userId) &&
    existing.source === source &&
    existing.totalCredits === credits &&
    sameExpiry(existing.expiresAt, expiresAt)
  );
};

export const grantCredits = async ({
  grantKey,
  userId,
  source,
  credits,
  expiresAt = null,
  metadata = {},
  session = null
}) => {
  const normalizedKey = typeof grantKey === "string"
    ? grantKey.trim()
    : grantKey;

  const normalizedExpiry = normalizeExpiry(expiresAt);

  validateGrant({
    grantKey: normalizedKey,
    userId,
    source,
    credits,
    expiresAt: normalizedExpiry
  });

  const createGrant = async (activeSession) => {
    const existing = await CreditGrant.findOne({
      grantKey: normalizedKey
    }).session(activeSession);

    if (existing) {
      if (!matchesGrant(existing, {
        userId,
        source,
        credits,
        expiresAt: normalizedExpiry
      })) {
        throw new Error("Grant key conflicts with an existing grant.");
      }

      return { grant: existing, duplicate: true };
    }

    const user = await User.findById(userId).session(activeSession);

    if (!user) {
      throw new Error("Credit grant user was not found.");
    }

    const [grant] = await CreditGrant.create([{
      grantKey: normalizedKey,
      userId,
      source,
      totalCredits: credits,
      remainingCredits: credits,
      expiresAt: normalizedExpiry,
      status: "active",
      metadata
    }], { session: activeSession });

    const balanceResult = await User.updateOne(
      { _id: userId },
      { $inc: { [BALANCE_FIELDS[source]]: credits } },
      { session: activeSession }
    );

    if (balanceResult.matchedCount !== 1) {
      throw new Error("Credit grant balance update failed.");
    }

    return { grant, duplicate: false };
  };

  if (session) {
    return createGrant(session);
  }

  try {
    return await runTransaction(createGrant);
  } catch (error) {
    if (error.code === 11000) {
      const existing = await CreditGrant.findOne({
        grantKey: normalizedKey
      });

      if (existing && matchesGrant(existing, {
        userId,
        source,
        credits,
        expiresAt: normalizedExpiry
      })) {
        return { grant: existing, duplicate: true };
      }

      if (existing) {
        throw new Error("Grant key conflicts with an existing grant.");
      }
    }

    throw error;
  }
};

export const expireCreditGrants = async ({
  userId,
  now = new Date()
} = {}) => {
  const filter = {
    status: "active",
    source: { $in: ["monthly", "promo"] },
    expiresAt: { $ne: null, $lte: now },
    remainingCredits: { $gt: 0 },
    ...(userId ? { userId } : {})
  };

  const candidates = await CreditGrant.find(filter)
    .select("_id userId source remainingCredits");

  let expiredCount = 0;
  let expiredCredits = 0;

  for (const candidate of candidates) {
    const result = await runTransaction(async (session) => {
      const grant = await CreditGrant.findOneAndUpdate(
        {
          _id: candidate._id,
          status: "active",
          remainingCredits: { $gt: 0 },
          expiresAt: { $ne: null, $lte: now }
        },
        {
          $set: {
            remainingCredits: 0,
            status: "expired",
            updatedAt: new Date()
          }
        },
        { new: false, session }
      );

      if (!grant) return null;

      const balanceField = BALANCE_FIELDS[grant.source];

      if (!balanceField) {
        throw new Error("Invalid credit grant source during expiry.");
      }

      const balanceResult = await User.updateOne(
        {
          _id: grant.userId,
          [balanceField]: { $gte: grant.remainingCredits }
        },
        {
          $inc: {
            [balanceField]: -grant.remainingCredits
          }
        },
        { session }
      );

      if (balanceResult.matchedCount !== 1) {
        throw new Error("Credit balance mismatch during grant expiry.");
      }

      return grant.remainingCredits;
    });

    if (result != null) {
      expiredCount += 1;
      expiredCredits += result;
    }
  }

  return { expiredCount, expiredCredits };
};
