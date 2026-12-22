import mongoose from "mongoose";

const creditPurchaseSchema = new mongoose.Schema(
  {
    purchaseKey: {
      type: String,
      required: true,
      unique: true,
      index: true,
      immutable: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },

    packId: {
      type: String,
      required: true,
      immutable: true,
    },

    credits: {
      type: Number,
      required: true,
      min: 1,
      immutable: true,
    },

    amountTotal: {
      type: Number,
      required: true,
      min: 1,
      immutable: true,
    },

    currency: {
      type: String,
      required: true,
      lowercase: true,
      immutable: true,
    },

    stripeCheckoutSessionId: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },

    stripePaymentIntentId: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "paid",
        "partially_refunded",
        "refunded",
        "failed",
        "canceled",
      ],
      default: "pending",
      index: true,
    },

    refundedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    disputeStatus: {
      type: String,
      enum: ["none", "open", "won", "lost"],
      default: "none",
      index: true,
    },

    disputeId: {
      type: String,
      default: null,
    },

    creditGrantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CreditGrant",
      default: null,
    },

    grantKey: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    refundedAt: {
      type: Date,
      default: null,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

creditPurchaseSchema.index({ userId: 1, createdAt: -1 });
creditPurchaseSchema.index({ userId: 1, status: 1 });

export default mongoose.models.CreditPurchase ||
  mongoose.model("CreditPurchase", creditPurchaseSchema);
