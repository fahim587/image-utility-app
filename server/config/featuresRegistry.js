// GOOGIZ Central Feature Registry

export const FEATURES_REGISTRY = Object.freeze({
  ai_generation: Object.freeze({
    id: "ai_generation",
    name: "AI Content & Media Generation",
    minTier: "pro",
    requiresCredits: true,
    defaultCreditCost: 1
  }),

  batch_processing: Object.freeze({
    id: "batch_processing",
    name: "Batch File Processing",
    minTier: "pro",
    requiresCredits: false
  }),

  priority_queue: Object.freeze({
    id: "priority_queue",
    name: "Priority Server Queue",
    minTier: "pro",
    requiresCredits: false
  }),

  studio_workspace: Object.freeze({
    id: "studio_workspace",
    name: "Studio Workspace",
    minTier: "studio",
    requiresCredits: false
  }),

  team_collaboration: Object.freeze({
    id: "team_collaboration",
    name: "Team Collaboration",
    minTier: "studio",
    requiresCredits: false
  }),

  basic_processing: Object.freeze({
    id: "basic_processing",
    name: "Basic Browser Processing",
    minTier: "free",
    requiresCredits: false
  })
});

export const getFeatureMeta = (featureId) => {
  if (typeof featureId !== "string") return null;

  return Object.hasOwn(FEATURES_REGISTRY, featureId)
    ? FEATURES_REGISTRY[featureId]
    : null;
};

const TIER_RANK = Object.freeze({
  free: 0,
  pro: 1,
  studio: 2
});

export const checkFeatureAccess = (userPlan, featureId) => {
  const feature = getFeatureMeta(featureId);
  if (!feature) return false;

  const plan = String(userPlan || "free").trim().toLowerCase();
  const userRank = TIER_RANK[plan];
  const requiredRank = TIER_RANK[feature.minTier];

  if (userRank === undefined || requiredRank === undefined) return false;

  return userRank >= requiredRank;
};
