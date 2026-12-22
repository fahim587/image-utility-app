import mongoose from "mongoose";

const creditGrantSchema = new mongoose.Schema({
  grantKey: {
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
  source: {
    type: String,
    enum: ["monthly", "topup", "promo"],
    required: true
  },
  totalCredits: {
    type: Number,
    required: true,
    min: 1
  },
  remainingCredits: {
    type: Number,
    required: true,
    min: 0
  },
  expiresAt: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ["active", "depleted", "expired"],
    default: "active",
    index: true
  },
  disputeFrozen: {
    type: Boolean,
    default: false,
    index: true
  },
  revoked: {
    type: Boolean,
    default: false,
    index: true
  },
  disputeId: {
    type: String,
    default: null
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

creditGrantSchema.index({ userId: 1, status: 1, expiresAt: 1 });

export default mongoose.models.CreditGrant ||
  mongoose.model("CreditGrant", creditGrantSchema);
