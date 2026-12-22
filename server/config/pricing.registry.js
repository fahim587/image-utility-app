export const PRICING_STATUS = Object.freeze({
  DRAFT: "draft",
  ACTIVE: "active",
  DISABLED: "disabled"
});

export const PRICING_REGISTRY = Object.freeze({
  // Add verified provider pricing configurations here.
  //
  // Example structure:
  //
  // "example-model-v1": Object.freeze({
  //   id: "example-model-v1",
  //   version: 1,
  //   status: PRICING_STATUS.ACTIVE,
  //   providerId: "provider-id",
  //   modelId: "model-id",
  //   currency: "USD",
  //   providerFeeRate: 0,
  //   fixedFeeUsd: 0,
  //   markupMultiplier: 2.25,
  //   creditsPerUsd: 1000,
  //   roundingCredits: 5,
  //   components: Object.freeze([
  //     Object.freeze({
  //       usageKey: "inputTokens",
  //       unit: "tokens",
  //       usdPerUnit: 0.000001
  //     }),
  //     Object.freeze({
  //       usageKey: "outputTokens",
  //       unit: "tokens",
  //       usdPerUnit: 0.000002
  //     })
  //   ])
  // })
});

export const getPricingMeta = (pricingId) => {
  if (typeof pricingId !== "string") return null;

  return Object.hasOwn(PRICING_REGISTRY, pricingId)
    ? PRICING_REGISTRY[pricingId]
    : null;
};

export const getActivePricing = () =>
  Object.values(PRICING_REGISTRY).filter(
    (item) => item.status === PRICING_STATUS.ACTIVE
  );
