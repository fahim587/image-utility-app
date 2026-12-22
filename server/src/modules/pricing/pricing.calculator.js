const isValidNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

const requireNonNegative = (value, field) => {
  if (!isValidNumber(value) || value < 0) {
    throw new TypeError(`${field} must be a finite non-negative number`);
  }
};

export function calculateUsagePrice({
  pricing,
  usage,
  creditsPerUsd = pricing?.creditsPerUsd ?? 1000,
  markupMultiplier = pricing?.markupMultiplier ?? 2.25,
  roundingCredits = pricing?.roundingCredits ?? 5
}) {
  if (!pricing || typeof pricing !== "object") {
    throw new TypeError("A pricing configuration is required");
  }

  if (!usage || typeof usage !== "object" || Array.isArray(usage)) {
    throw new TypeError("Usage must be an object");
  }

  if (pricing.status !== "active") {
    throw new Error("Pricing configuration is not active");
  }

  if (pricing.currency !== "USD") {
    throw new Error("Only USD pricing is currently supported");
  }

  if (!Array.isArray(pricing.components) || pricing.components.length === 0) {
    throw new Error("Pricing components are required");
  }

  requireNonNegative(creditsPerUsd, "creditsPerUsd");
  requireNonNegative(markupMultiplier, "markupMultiplier");
  requireNonNegative(roundingCredits, "roundingCredits");

  if (creditsPerUsd === 0 || markupMultiplier === 0 || roundingCredits === 0) {
    throw new RangeError("Pricing multipliers and rounding must be greater than zero");
  }

  if (!Number.isSafeInteger(roundingCredits)) {
    throw new RangeError("roundingCredits must be a safe integer");
  }

  const providerFeeRate = pricing.providerFeeRate ?? 0;
  const fixedFeeUsd = pricing.fixedFeeUsd ?? 0;

  requireNonNegative(providerFeeRate, "providerFeeRate");
  requireNonNegative(fixedFeeUsd, "fixedFeeUsd");

  const breakdown = pricing.components.map((component) => {
    if (!component || typeof component.usageKey !== "string") {
      throw new TypeError("Each pricing component needs a usageKey");
    }

    if (typeof component.unit !== "string" || !component.unit.trim()) {
      throw new TypeError("Each pricing component needs a unit");
    }

    requireNonNegative(component.usdPerUnit, "usdPerUnit");

    const quantity = usage[component.usageKey] ?? 0;
    requireNonNegative(quantity, component.usageKey);

    const providerCostUsd = quantity * component.usdPerUnit;

    if (!Number.isFinite(providerCostUsd)) {
      throw new RangeError("Calculated provider cost is not finite");
    }

    return Object.freeze({
      usageKey: component.usageKey,
      unit: component.unit,
      quantity,
      usdPerUnit: component.usdPerUnit,
      providerCostUsd
    });
  });

  const providerCostUsd = breakdown.reduce(
    (total, item) => total + item.providerCostUsd,
    0
  );

  const providerFeeUsd = providerCostUsd * providerFeeRate;
  const variableCostUsd = providerCostUsd + providerFeeUsd + fixedFeeUsd;
  const customerPriceUsd = variableCostUsd * markupMultiplier;
  const rawCredits = customerPriceUsd * creditsPerUsd;

  if (!Number.isFinite(rawCredits) || !Number.isSafeInteger(Math.ceil(rawCredits))) {
    throw new RangeError("Calculated credit amount is outside the safe range");
  }

  const credits = Math.ceil(
    Math.ceil(rawCredits) / roundingCredits
  ) * roundingCredits;

  return Object.freeze({
    currency: "USD",
    providerCostUsd,
    providerFeeUsd,
    fixedFeeUsd,
    variableCostUsd,
    markupMultiplier,
    customerPriceUsd,
    rawCredits,
    credits,
    breakdown: Object.freeze(breakdown)
  });
}
