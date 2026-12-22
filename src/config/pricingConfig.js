// GOOGIZ frontend plan display configuration.
// Server-side entitlement and checkout remain authoritative.

export const FRONTEND_PLANS = Object.freeze({
  free: Object.freeze({
    id: "free",
    name: "Free",
    priceDisplay: "$0",
    periodDisplay: "/forever",
    salesEnabled: true,
    badge: null,
    buttonText: "Current Plan",
    features: [
      "Essential Image Tools",
      "Essential PDF Tools",
      "Video & Audio Utilities",
      "Free Utility Tools",
      "Browser-Based Processing"
    ]
  }),

  pro: Object.freeze({
    id: "pro",
    name: "Pro",
    priceDisplay: "$7",
    periodDisplay: "/month",
    salesEnabled: true,
    badge: "MOST POPULAR",
    buttonText: "Upgrade to Pro",
    features: [
      "Everything in Free",
      "AI Tools Access",
      "Credit-Based AI Usage",
      "Batch Processing",
      "Advanced Processing",
      "Ad-Free Experience",
      "Priority Support"
    ]
  }),

  studio: Object.freeze({
    id: "studio",
    name: "Studio",
    priceDisplay: "Coming soon",
    periodDisplay: "",
    salesEnabled: false,
    badge: "COMING SOON",
    buttonText: "Coming Soon",
    features: [
      "Everything in Pro",
      "Studio Workspace",
      "Team Collaboration",
      "Shared AI Credits",
      "Advanced Team Controls"
    ]
  })
});

export const getFrontendPlan = (planId) =>
  FRONTEND_PLANS[String(planId || "free").trim().toLowerCase()] ||
  FRONTEND_PLANS.free;
