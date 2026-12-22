const DEFAULT_MODEL_ID = "openai/gpt-4o-mini";

function readPositiveNumber(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid ${name}: expected a positive number`);
  }

  return value;
}

export const MODEL_REGISTRY = Object.freeze({
  [DEFAULT_MODEL_ID]: Object.freeze({
    id: DEFAULT_MODEL_ID,
    providerId: "openrouter",
    active: true,
    inputUsdPerMillionTokens: readPositiveNumber(
      "GOOGIZ_GPT4O_MINI_INPUT_USD_PER_MILLION",
      0.15
    ),
    outputUsdPerMillionTokens: readPositiveNumber(
      "GOOGIZ_GPT4O_MINI_OUTPUT_USD_PER_MILLION",
      0.60
    ),
    maxInputTokens: 16000,
    maxOutputTokens: 1800,
    pricingVersion: "2026-12-22-v1",
  }),
});

export function getModelConfig(modelId = DEFAULT_MODEL_ID) {
  const model = MODEL_REGISTRY[modelId];

  if (!model || !model.active) {
    const error = new Error(`Model is not registered or inactive: ${modelId}`);
    error.code = "MODEL_NOT_AVAILABLE";
    throw error;
  }

  return model;
}

export { DEFAULT_MODEL_ID };
