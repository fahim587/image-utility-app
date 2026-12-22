import mongoose from "mongoose";

const usageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    index: true
  },

  tool: { type: String, index: true },
  date: { type: Date, default: Date.now },

  providerId: { type: String, default: null },
  modelId: { type: String, default: null },

  pricingType: { type: String, enum: ["token", "unit"], default: "token" },
  unitType: { type: String, default: null },
  units: { type: Number, default: null, min: 0 },

  usageAvailable: { type: Boolean, default: false },
  promptTokens: { type: Number, default: null, min: 0 },
  completionTokens: { type: Number, default: null, min: 0 },
  totalTokens: { type: Number, default: null, min: 0 },

  providerReportedCost: { type: Number, default: null, min: 0 },
  providerCostUnit: { type: String, default: null },
  generationId: { type: String, default: null, index: true },

  pricingVersion: { type: String, default: null, maxlength: 100 },
  providerCostUsd: { type: Number, default: null, min: 0 },
  customerPriceUsd: { type: Number, default: null, min: 0 },
  creditsCharged: { type: Number, default: 0, min: 0 }
});

export default mongoose.models.Usage ||
  mongoose.model("Usage", usageSchema);
