// GOOGIZ Central Plan Registry
// Add future plans here; entitlement logic reads this registry.

export const PLANS = Object.freeze({
  FREE: Object.freeze({
    id: "free",
    name: "Free",
    price: 0,
    amountCents: 0,
    currency: "usd",
    billingPeriod: "forever",
    salesEnabled: true,
    dailyAiLimit: 0,
    maxBatchSize: 1,
    prioritySupport: false,
    features: [
      "Free Image Tools",
      "Free PDF Tools",
      "Free Video Tools",
      "Free Audio Tools",
      "Free Utility Tools"
    ]
  }),

  PRO: Object.freeze({
    id: "pro",
    name: "Pro",
    price: 7,
    amountCents: 700,
    currency: "usd",
    billingPeriod: "month",
    salesEnabled: true,
    dailyAiLimit: 500,
    maxBatchSize: 100,
    prioritySupport: true,
    features: [
      "Everything in Free",
      "AI Tools Access",
      "Credit-Based AI Usage",
      "Advanced Processing",
      "Batch Processing",
      "Ad-Free Experience",
      "Priority Support"
    ]
  }),

  STUDIO: Object.freeze({
    id: "studio",
    name: "Studio",
    price: null,
    amountCents: null,
    currency: "usd",
    billingPeriod: "month",
    salesEnabled: false,
    dailyAiLimit: 2000,
    maxBatchSize: 500,
    prioritySupport: true,
    features: [
      "Everything in Pro",
      "Studio Workspace",
      "Team Collaboration",
      "Shared AI Credits",
      "Advanced Team Controls"
    ]
  })
});

export const getPlanConfig = (planId) => {
  const id = String(planId || "free").trim().toLowerCase();

  if (id === "pro") return PLANS.PRO;
  if (id === "studio") return PLANS.STUDIO;

  return PLANS.FREE;
};

export const getSellablePlans = () =>
  Object.values(PLANS).filter(
    (plan) => plan.salesEnabled && Number.isFinite(plan.price) && plan.price > 0
  );

export const isPaidPlan = (planId) =>
  ["pro", "studio"].includes(
    String(planId || "").trim().toLowerCase()
  );

export const isValidPlan = (planId) =>
  Object.hasOwn(PLANS, String(planId || "").trim().toUpperCase());

export default PLANS;
