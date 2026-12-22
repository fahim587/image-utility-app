import mongoose from "mongoose";

const stripeEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true,
    immutable: true,
  },

  type: {
    type: String,
    required: true,
  },

  status: {
    type: String,
    enum: ["processing", "processed", "failed"],
    index: true,
  },

  attempts: {
    type: Number,
    default: 1,
    min: 0,
  },

  leaseUntil: {
    type: Date,
    default: null,
  },

  claimToken: {
    type: String,
  },

  processedAt: {
    type: Date,
    default: null,
  },

  lastError: {
    type: String,
    default: null,
  },

}, {
  timestamps: true,
});

export default mongoose.models.StripeEvent ||
  mongoose.model("StripeEvent", stripeEventSchema);
