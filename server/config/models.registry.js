export const MODEL_STATUS = Object.freeze({
  UNPRICED: "unpriced",
  ACTIVE: "active",
  DISABLED: "disabled"
});

const model = (config) => Object.freeze({
  status: MODEL_STATUS.UNPRICED,
  pricingId: null,
  ...config
});

export const MODELS_REGISTRY = Object.freeze({

  "openai/gpt-4o-mini": model({
    id: "openai/gpt-4o-mini",
    name: "GPT-4o Mini",
    providerId: "openrouter",
    capability: "text_generation",
    billingUnit: "tokens",
    supports: ["text", "json", "image"]
  })

});

export const getModelMeta = (modelId) => {
  if (typeof modelId !== "string") return null;

  return Object.hasOwn(MODELS_REGISTRY, modelId)
    ? MODELS_REGISTRY[modelId]
    : null;
};

export const getModelsByProvider = (providerId) =>
  Object.values(MODELS_REGISTRY).filter(
    (item) => item.providerId === providerId
  );

export const getModelsByCapability = (capability) =>
  Object.values(MODELS_REGISTRY).filter(
    (item) => item.capability === capability
  );

export const getActiveModels = () =>
  Object.values(MODELS_REGISTRY).filter(
    (item) => item.status === MODEL_STATUS.ACTIVE
  );
