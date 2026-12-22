export const PROVIDER_STATUS = Object.freeze({
  REGISTERED: "registered",
  ACTIVE: "active",
  DISABLED: "disabled"
});

export const PROVIDERS_REGISTRY = Object.freeze({
  openrouter: Object.freeze({
    id: "openrouter",
    name: "OpenRouter",
    status: PROVIDER_STATUS.REGISTERED,
    baseUrl: "https://openrouter.ai/api/v1",
    apiKeyEnv: "OPENROUTER_API_KEY",
    billingType: "usage_based",
    supportsUsageReporting: true
  }),

  fal: Object.freeze({
    id: "fal",
    name: "fal",
    status: PROVIDER_STATUS.REGISTERED,
    baseUrl: "https://fal.run",
    apiKeyEnv: "FAL_KEY",
    billingType: "usage_based",
    supportsUsageReporting: true
  }),

  elevenlabs: Object.freeze({
    id: "elevenlabs",
    name: "ElevenLabs",
    status: PROVIDER_STATUS.REGISTERED,
    baseUrl: "https://api.elevenlabs.io",
    apiKeyEnv: "ELEVENLABS_API_KEY",
    billingType: "usage_based",
    supportsUsageReporting: true
  })
});

export const getProviderMeta = (providerId) => {
  if (typeof providerId !== "string") return null;

  return Object.hasOwn(PROVIDERS_REGISTRY, providerId)
    ? PROVIDERS_REGISTRY[providerId]
    : null;
};

export const getRegisteredProviders = () =>
  Object.values(PROVIDERS_REGISTRY);
