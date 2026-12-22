import {
  resolveEntitlement
} from "../src/modules/entitlements/entitlement.service.js";

import {
  reserveCredits,
  commitCredits,
  settleCredits,
  refundCredits
} from "../src/modules/capabilities/credit.service.js";

export const requireEntitlement = (options = {}) => {
  return async (req, res, next) => {
    try {
      const user = req.user;

      const toolId =
        options.toolId ||
        req.body?.toolId ||
        req.params?.toolId;

      const featureId = options.featureId;

      const decision = resolveEntitlement({
        user,
        toolId,
        featureId,
        capabilityId: options.capabilityId,
        isAi: options.isAi === true,
        minTier: options.minTier,
        creditCost: options.creditCost
      });

      if (!decision.allowed) {
        return res.status(decision.status).json({
          success: false,
          error: decision.message,
          code: decision.code
        });
      }

      if (decision.isAiTool) {
        req.reserveUsage = async (usageToolId = toolId || "ai-general", reservationOptions = {}) =>
          reserveCredits({
            userId: user._id,
            tool: usageToolId,
            credits: reservationOptions.credits ?? decision.requiredCredits,
            dailyLimit: decision.dailyLimit,
            pricingSnapshot: reservationOptions.pricingSnapshot ?? null
          });

        req.commitUsage = (reservation, metadata = {}) =>
    commitCredits(reservation, metadata);
        req.settleUsage = settleCredits;
        req.refundUsage = refundCredits;
      }

      req.userPlan = decision.plan;
      req.toolMeta = decision.toolMeta;
      req.featureMeta = decision.featureMeta;
      req.capabilityMeta = decision.capability;

      return next();
    } catch (err) {
      console.error("Entitlement Error:", err);

      return res.status(500).json({
        success: false,
        error: "Entitlement check failed.",
        code: "ENTITLEMENT_ERROR"
      });
    }
  };
};
