import mongoose from "mongoose";

const creditTransactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },

  tool: { type: String, required: true },
  credits: { type: Number, required: true, min: 0 },
  reservedCredits: { type: Number, default: null, min: 0 },
  settledCredits: { type: Number, default: null, min: 0 },
  releasedCredits: { type: Number, default: 0, min: 0 },
  unrestorableCredits: { type: Number, default: 0, min: 0 },
  settlementVersion: { type: Number, default: 0, min: 0 },

  promoCredits: { type: Number, default: 0, min: 0 },

  grantAllocations: [{
    grantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CreditGrant",
      required: true
    },
    source: {
      type: String,
      enum: ["promo", "monthly", "topup"],
      required: true
    },
    credits: { type: Number, required: true, min: 1 }
  }],

  grantLedgerVersion: { type: Number, default: 0 },
  monthlyCredits: { type: Number, default: 0, min: 0 },
  topupCredits: { type: Number, default: 0, min: 0 },
  legacyCredits: { type: Number, default: 0, min: 0 },

  // Provider usage snapshot; does not change credit billing.
  providerId: { type: String, default: null },
  modelId: { type: String, default: null },
  providerUsage: { type: mongoose.Schema.Types.Mixed, default: null },
  usageCapturedAt: { type: Date, default: null },

  pricingVersion: { type: String, default: null, maxlength: 100 },
  pricingSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
  providerCostUsd: { type: Number, default: null, min: 0 },
  customerPriceUsd: { type: Number, default: null, min: 0 },

  status: {
    type: String,
    enum: ["reserved", "committed", "refunded"],
    default: "reserved",
    index: true
  },

  usageDate: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null }
});

export default mongoose.models.CreditTransaction ||
  mongoose.model("CreditTransaction", creditTransactionSchema);
