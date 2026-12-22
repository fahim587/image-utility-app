import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },

  plan: {
    type: String,
    enum: ["free", "pro", "studio"],
    default: "free",
  },

  isPro: { type: Boolean, default: false },

  usageCount: { type: Number, default: 0 },
  usageLimit: { type: Number, default: 5 },

  // Legacy balance retained for backward compatibility.
  aiCredits: { type: Number, default: 0, min: 0 },
  monthlyAiCredits: { type: Number, default: 0, min: 0 },
  topupAiCredits: { type: Number, default: 0, min: 0 },
  promoAiCredits: { type: Number, default: 0, min: 0 },
  creditReservationSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
  reservedAiCredits: { type: Number, default: 0 },
  aiUsageDate: { type: String, default: null },
  aiUsageToday: { type: Number, default: 0 },
  lastUsageDate: { type: Date, default: Date.now },

  subscriptionDate: { type: Date },
  stripeCustomerId: { type: String, default: null },
  stripeSubscriptionId: { type: String, default: null },
  subscriptionStatus: {
    type: String,
    enum: ["inactive", "active", "trialing", "past_due", "canceled", "unpaid"],
    default: "inactive",
  },
  currentPeriodEnd: { type: Date, default: null },
  cancelAtPeriodEnd: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.models.User || mongoose.model("User", userSchema);
export default User;
