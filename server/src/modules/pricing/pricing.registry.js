import { getModelConfig, DEFAULT_MODEL_ID } from "./model.registry.js";

const CREDITS_PER_USD = 1000;
const DEFAULT_MARKUP_MULTIPLIER = 2.25;
const DEFAULT_ROUNDING_CREDITS = 5;

function positiveInteger(value, name) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive safe integer`);
  }
  return value;
}

function roundCredits(value, increment = DEFAULT_ROUNDING_CREDITS) {
  return Math.ceil(value / increment) * increment;
}

export function getPricingConfig(modelId = DEFAULT_MODEL_ID) {
  const model = getModelConfig(modelId);

  return Object.freeze({
    modelId: model.id,
    providerId: model.providerId,
    currency: "USD",
    pricingVersion: model.pricingVersion,
    inputUsdPerMillionTokens: model.inputUsdPerMillionTokens,
    outputUsdPerMillionTokens: model.outputUsdPerMillionTokens,
    maxInputTokens: model.maxInputTokens,
    maxOutputTokens: model.maxOutputTokens,
    creditsPerUsd: CREDITS_PER_USD,
    markupMultiplier: DEFAULT_MARKUP_MULTIPLIER,
    roundingCredits: DEFAULT_ROUNDING_CREDITS,
  });
}

export function calculateMaximumReservation({
  modelId = DEFAULT_MODEL_ID,
  maxInputTokens,
  maxOutputTokens,
} = {}) {
  const pricing = getPricingConfig(modelId);
  const inputTokens = positiveInteger(
    maxInputTokens ?? pricing.maxInputTokens,
    "maxInputTokens"
  );
  const outputTokens = positiveInteger(
    maxOutputTokens ?? pricing.maxOutputTokens,
    "maxOutputTokens"
  );

  if (
    inputTokens > pricing.maxInputTokens ||
    outputTokens > pricing.maxOutputTokens
  ) {
    const error = new Error("Requested token reservation exceeds model limits");
    error.code = "TOKEN_LIMIT_EXCEEDED";
    error.statusCode = 400;
    throw error;
  }

  const inputCost =
    (inputTokens / 1_000_000) * pricing.inputUsdPerMillionTokens;
  const outputCost =
    (outputTokens / 1_000_000) * pricing.outputUsdPerMillionTokens;

  const maximumProviderCostUsd = inputCost + outputCost;
  const maximumCustomerPriceUsd =
    maximumProviderCostUsd * pricing.markupMultiplier;

  const maximumCredits = roundCredits(
    maximumCustomerPriceUsd * pricing.creditsPerUsd,
    pricing.roundingCredits
  );

  return Object.freeze({
    modelId: pricing.modelId,
    providerId: pricing.providerId,
    pricingVersion: pricing.pricingVersion,
    currency: pricing.currency,
    maxInputTokens: inputTokens,
    maxOutputTokens: outputTokens,
    maximumProviderCostUsd,
    maximumCustomerPriceUsd,
    maximumCredits: positiveInteger(maximumCredits, "maximumCredits"),
  });
}

export function calculateActualUsageCredits({
  modelId = DEFAULT_MODEL_ID,
  promptTokens,
  completionTokens,
  providerReportedCost,
  providerCostUnit = "USD",
} = {}) {
  const pricing = getPricingConfig(modelId);

  if (
    !Number.isSafeInteger(promptTokens) ||
    promptTokens < 0 ||
    !Number.isSafeInteger(completionTokens) ||
    completionTokens < 0
  ) {
    const error = new Error("Valid provider token usage is required");
    error.code = "INVALID_PROVIDER_USAGE";
    throw error;
  }

  let providerCostUsd;

  if (providerReportedCost !== undefined && providerReportedCost !== null) {
    if (
      providerCostUnit !== "USD" ||
      !Number.isFinite(Number(providerReportedCost)) ||
      Number(providerReportedCost) < 0
    ) {
      const error = new Error("Invalid provider-reported USD cost");
      error.code = "INVALID_PROVIDER_COST";
      throw error;
    }

    providerCostUsd = Number(providerReportedCost);
  } else {
    providerCostUsd =
      (promptTokens / 1_000_000) * pricing.inputUsdPerMillionTokens +
      (completionTokens / 1_000_000) * pricing.outputUsdPerMillionTokens;
  }

  const customerPriceUsd =
    providerCostUsd * pricing.markupMultiplier;

  const credits = roundCredits(
    customerPriceUsd * pricing.creditsPerUsd,
    pricing.roundingCredits
  );

  return Object.freeze({
    modelId: pricing.modelId,
    providerId: pricing.providerId,
    pricingVersion: pricing.pricingVersion,
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    providerCostUsd,
    customerPriceUsd,
    credits,
    usageAvailable: true,
  });
}
