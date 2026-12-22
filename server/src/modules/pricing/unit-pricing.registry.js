const CREDITS_PER_USD = 1000;
const MARKUP_MULTIPLIER = 2.25;
const ROUNDING_CREDITS = 5;

function readRate(name) {
  const raw = process.env[name];

  if (raw === undefined || raw === "") return null;

  const value = Number(raw);

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid ${name}: expected a positive USD rate`);
  }

  return value;
}

function createModel({
  id,
  providerId,
  unitType,
  unitLabel,
  envName,
  maxUnits,
}) {
  const providerUsdPerUnit = readRate(envName);

  return Object.freeze({
    id,
    providerId,
    unitType,
    unitLabel,
    providerUsdPerUnit,
    maxUnits,
    active: providerUsdPerUnit !== null,
    pricingVersion: "2026-12-22-unit-v1",
    currency: "USD",
  });
}

export const UNIT_MODEL_REGISTRY = Object.freeze({
  "fal-ai/flux-schnell": createModel({
    id: "fal-ai/flux-schnell",
    providerId: "fal",
    unitType: "image",
    unitLabel: "image",
    envName: "GOOGIZ_FLUX_SCHNELL_USD_PER_IMAGE",
    maxUnits: 4,
  }),

  "fal-ai/kling-video": createModel({
    id: "fal-ai/kling-video",
    providerId: "fal",
    unitType: "second",
    unitLabel: "video second",
    envName: "GOOGIZ_KLING_USD_PER_SECOND",
    maxUnits: 30,
  }),

  "elevenlabs/tts-turbo": createModel({
    id: "elevenlabs/tts-turbo",
    providerId: "elevenlabs",
    unitType: "1000_characters",
    unitLabel: "1000 characters",
    envName: "GOOGIZ_ELEVENLABS_TTS_USD_PER_1000_CHARS",
    maxUnits: 10,
  }),

  "elevenlabs/scribe": createModel({
    id: "elevenlabs/scribe",
    providerId: "elevenlabs",
    unitType: "minute",
    unitLabel: "audio minute",
    envName: "GOOGIZ_ELEVENLABS_STT_USD_PER_MINUTE",
    maxUnits: 60,
  }),
});

export function getUnitModelConfig(modelId) {
  const model = UNIT_MODEL_REGISTRY[modelId];

  if (!model || !model.active) {
    const error = new Error(
      `Unit pricing model is not configured or inactive: ${modelId}`
    );
    error.code = "MODEL_NOT_AVAILABLE";
    error.statusCode = 503;
    throw error;
  }

  return model;
}

function validateUnits(model, units) {
  if (
    !Number.isFinite(units) ||
    units <= 0 ||
    (["image", "1000_characters"].includes(model.unitType) &&
      !Number.isSafeInteger(units))
  ) {
    const error = new Error(`Invalid usage units for ${model.unitType}`);
    error.code = "INVALID_USAGE_UNITS";
    error.statusCode = 400;
    throw error;
  }

  if (units > model.maxUnits) {
    const error = new Error("Requested usage exceeds model limits");
    error.code = "UNIT_LIMIT_EXCEEDED";
    error.statusCode = 400;
    throw error;
  }
}

function calculateCredits(providerCostUsd) {
  const customerPriceUsd = providerCostUsd * MARKUP_MULTIPLIER;
  const rawCredits = customerPriceUsd * CREDITS_PER_USD;

  const credits =
    Math.ceil(rawCredits / ROUNDING_CREDITS) * ROUNDING_CREDITS;

  if (!Number.isSafeInteger(credits) || credits <= 0) {
    throw new Error("Calculated credits are outside safe limits");
  }

  return { customerPriceUsd, credits };
}

export function calculateUnitReservation({ modelId, units } = {}) {
  const model = getUnitModelConfig(modelId);
  validateUnits(model, units);

  const maximumProviderCostUsd = model.providerUsdPerUnit * units;
  const { customerPriceUsd, credits } = calculateCredits(
    maximumProviderCostUsd
  );

  return Object.freeze({
    modelId: model.id,
    providerId: model.providerId,
    unitType: model.unitType,
    units,
    pricingVersion: model.pricingVersion,
    currency: model.currency,
    maximumProviderCostUsd,
    maximumCustomerPriceUsd: customerPriceUsd,
    maximumCredits: credits,
  });
}

export function calculateActualUnitUsageCredits({
  modelId,
  units,
  reservedUnits,
} = {}) {
  const model = getUnitModelConfig(modelId);
  validateUnits(model, units);

  if (
    reservedUnits !== undefined &&
    (!Number.isFinite(reservedUnits) ||
      reservedUnits <= 0 ||
      units > reservedUnits)
  ) {
    const error = new Error("Actual usage exceeds reserved units");
    error.code = "UNIT_SETTLEMENT_EXCEEDS_RESERVATION";
    error.statusCode = 409;
    throw error;
  }

  const providerCostUsd = model.providerUsdPerUnit * units;
  const { customerPriceUsd, credits } = calculateCredits(providerCostUsd);

  return Object.freeze({
    modelId: model.id,
    providerId: model.providerId,
    unitType: model.unitType,
    units,
    pricingVersion: model.pricingVersion,
    providerCostUsd,
    customerPriceUsd,
    credits,
    usageAvailable: true,
  });
}
