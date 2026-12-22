import { getPlanConfig } from "../../../config/plans.js";
import {
  getToolMeta,
  isRegisteredTool
} from "../../../config/toolsRegistry.js";
import { getFeatureMeta } from "../../../config/featuresRegistry.js";
import {
  getCapability,
  CAPABILITY_STATUS
} from "../capabilities/capabilities.registry.js";

const TIER_RANK = Object.freeze({
  free: 0,
  pro: 1,
  studio: 2
});

const deny = (status, code, message) => ({
  allowed: false,
  status,
  code,
  message
});

export const resolveEffectivePlan = (user) => {
  let plan = String(user?.plan || "free").trim().toLowerCase();

  if (!Object.hasOwn(TIER_RANK, plan)) {
    plan = user?.isPro === true ? "pro" : "free";
  }

  if (user?.isPro === true && plan === "free") {
    plan = "pro";
  }

  return plan;
};

export const resolveEntitlement = ({
  user,
  toolId,
  featureId,
  capabilityId,
  isAi = false,
  minTier,
  creditCost
}) => {
  if (!user?._id) {
    return deny(401, "UNAUTHORIZED", "Login required.");
  }

  const plan = resolveEffectivePlan(user);
  const planConfig = getPlanConfig(plan);

  if (toolId && !isRegisteredTool(toolId)) {
    return deny(403, "TOOL_NOT_REGISTERED", "This tool is not registered or enabled.");
  }

  const toolMeta = toolId ? getToolMeta(toolId) : null;
  const isAiTool = Boolean(toolMeta?.isAi || isAi);

  const resolvedFeatureId = featureId ||
    (isAiTool ? "ai_generation" : "basic_processing");

  const featureMeta = getFeatureMeta(resolvedFeatureId);

  if (!featureMeta) {
    return deny(403, "FEATURE_NOT_REGISTERED", "This feature is not registered or enabled.");
  }

  const resolvedCapabilityId = capabilityId || resolvedFeatureId;
  const capability = getCapability(resolvedCapabilityId);

  if (!capability || capability.status !== CAPABILITY_STATUS.ACTIVE) {
    return deny(403, "CAPABILITY_DISABLED", "This capability is not currently available.");
  }

  const requiredTier = toolMeta?.tier || minTier || featureMeta.minTier;

  if (
    !Object.hasOwn(TIER_RANK, requiredTier) ||
    TIER_RANK[plan] < TIER_RANK[requiredTier] ||
    !Object.hasOwn(TIER_RANK, featureMeta.minTier) ||
    TIER_RANK[plan] < TIER_RANK[featureMeta.minTier]
  ) {
    return deny(403, "PLAN_UPGRADE_REQUIRED", "Your plan does not include this feature.");
  }

  let requiredCredits = null;

  if (isAiTool) {
    if (!Number.isSafeInteger(planConfig.dailyAiLimit) || planConfig.dailyAiLimit <= 0) {
      return deny(403, "AI_USAGE_DISABLED", "AI usage is not enabled for this plan.");
    }

    requiredCredits =
      creditCost ??
      toolMeta?.costCredits ??
      featureMeta.defaultCreditCost;

    if (!Number.isSafeInteger(requiredCredits) || requiredCredits <= 0) {
      return deny(400, "INVALID_CREDIT_COST", "AI credit cost must be a positive integer.");
    }
  }

  return {
    allowed: true,
    plan,
    planConfig,
    toolMeta,
    featureMeta,
    capability,
    isAiTool,
    requiredCredits,
    dailyLimit: planConfig.dailyAiLimit
  };
};
