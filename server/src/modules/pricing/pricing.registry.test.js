import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateMaximumReservation,
  calculateActualUsageCredits,
  getPricingConfig,
} from "./pricing.registry.js";

test("pricing config returns registered model and version", () => {
  const config = getPricingConfig();

  assert.equal(config.modelId, "openai/gpt-4o-mini");
  assert.equal(config.providerId, "openrouter");
  assert.equal(config.currency, "USD");
  assert.ok(config.pricingVersion);
});

test("maximum reservation covers configured input and output limits", () => {
  const result = calculateMaximumReservation();

  assert.equal(result.maxInputTokens, 16000);
  assert.equal(result.maxOutputTokens, 1800);
  assert.ok(result.maximumCredits > 0);
  assert.equal(result.maximumCredits % 5, 0);
});

test("maximum reservation rejects token limits above model configuration", () => {
  assert.throws(
    () => calculateMaximumReservation({ maxInputTokens: 16001 }),
    { code: "TOKEN_LIMIT_EXCEEDED" }
  );
});

test("actual usage calculates credits from registered token rates", () => {
  const result = calculateActualUsageCredits({
    promptTokens: 1000,
    completionTokens: 500,
  });

  assert.equal(result.totalTokens, 1500);
  assert.equal(result.usageAvailable, true);
  assert.ok(result.credits > 0);
  assert.equal(result.credits % 5, 0);
});

test("provider-reported USD cost takes precedence over token estimate", () => {
  const result = calculateActualUsageCredits({
    promptTokens: 1000,
    completionTokens: 500,
    providerReportedCost: 0.01,
    providerCostUnit: "USD",
  });

  assert.equal(result.providerCostUsd, 0.01);
  assert.equal(result.customerPriceUsd, 0.0225);
  assert.equal(result.credits, 25);
});

test("actual usage rejects missing or invalid token counts", () => {
  assert.throws(
    () => calculateActualUsageCredits({
      promptTokens: undefined,
      completionTokens: 10,
    }),
    { code: "INVALID_PROVIDER_USAGE" }
  );
});

test("actual usage rejects non-USD provider cost units", () => {
  assert.throws(
    () => calculateActualUsageCredits({
      promptTokens: 10,
      completionTokens: 10,
      providerReportedCost: 0.01,
      providerCostUnit: "EUR",
    }),
    { code: "INVALID_PROVIDER_COST" }
  );
});

test("pricing config rejects unknown models", () => {
  assert.throws(
    () => getPricingConfig("unknown/model"),
    { code: "MODEL_NOT_AVAILABLE" }
  );
});
