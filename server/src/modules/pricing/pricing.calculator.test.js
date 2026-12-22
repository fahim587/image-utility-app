import test from "node:test";
import assert from "node:assert/strict";

import { calculateUsagePrice } from "./pricing.calculator.js";

const pricing = {
  id: "test-model",
  status: "active",
  currency: "USD",
  providerFeeRate: 0.055,
  fixedFeeUsd: 0,
  markupMultiplier: 2.25,
  creditsPerUsd: 1000,
  roundingCredits: 5,
  components: [
    {
      usageKey: "inputTokens",
      unit: "tokens",
      usdPerUnit: 0.000001
    },
    {
      usageKey: "outputTokens",
      unit: "tokens",
      usdPerUnit: 0.000002
    }
  ]
};

test("calculates multi-component token pricing", () => {
  const result = calculateUsagePrice({
    pricing,
    usage: {
      inputTokens: 1000,
      outputTokens: 500
    }
  });

  assert.equal(result.providerCostUsd, 0.002);
  assert.equal(result.providerFeeUsd, 0.00011);
  assert.equal(result.variableCostUsd, 0.00211);
  assert.equal(result.customerPriceUsd, 0.0047475);
  assert.equal(result.credits, 5);
  assert.equal(result.breakdown.length, 2);
});

test("supports different usage units", () => {
  const imagePricing = {
    ...pricing,
    components: [
      {
        usageKey: "images",
        unit: "images",
        usdPerUnit: 0.02
      }
    ]
  };

  const result = calculateUsagePrice({
    pricing: imagePricing,
    usage: { images: 3 }
  });

  assert.equal(result.providerCostUsd, 0.06);
  assert.equal(result.credits, 145);
});

test("defaults missing usage quantities to zero", () => {
  const result = calculateUsagePrice({
    pricing,
    usage: {}
  });

  assert.equal(result.providerCostUsd, 0);
  assert.equal(result.credits, 0);
});

test("rejects inactive pricing", () => {
  assert.throws(
    () => calculateUsagePrice({
      pricing: { ...pricing, status: "disabled" },
      usage: {}
    }),
    /not active/
  );
});

test("rejects missing pricing configuration", () => {
  assert.throws(
    () => calculateUsagePrice({
      pricing: null,
      usage: {}
    }),
    /required/
  );
});

test("rejects negative usage", () => {
  assert.throws(
    () => calculateUsagePrice({
      pricing,
      usage: { inputTokens: -10 }
    }),
    /non-negative/
  );
});

test("rejects invalid rates", () => {
  const invalidPricing = {
    ...pricing,
    components: [
      {
        usageKey: "tokens",
        unit: "tokens",
        usdPerUnit: -1
      }
    ]
  };

  assert.throws(
    () => calculateUsagePrice({
      pricing: invalidPricing,
      usage: { tokens: 100 }
    }),
    /non-negative/
  );
});

test("rejects unsupported currency", () => {
  assert.throws(
    () => calculateUsagePrice({
      pricing: { ...pricing, currency: "EUR" },
      usage: {}
    }),
    /USD/
  );
});
