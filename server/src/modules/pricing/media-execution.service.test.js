import test from "node:test";
import assert from "node:assert/strict";

import {
  executeMediaWithCredits,
} from "./media-execution.service.js";

function createPricing({
  maximumCredits = 100,
  actualCredits = 40,
  maximumUnits = 5,
} = {}) {
  return {
    reserve: ({ modelId, units }) => ({
      modelId,
      providerId: "mock-provider",
      unitType: "image",
      units,
      pricingVersion: "test-v1",
      currency: "USD",
      maximumCredits,
    }),
    settle: ({ modelId, units, reservedUnits }) => {
      if (units > reservedUnits) {
        const error = new Error("Usage exceeds reservation");
        error.code = "UNIT_SETTLEMENT_EXCEEDS_RESERVATION";
        throw error;
      }

      return {
        modelId,
        providerId: "mock-provider",
        unitType: "image",
        units,
        pricingVersion: "test-v1",
        providerCostUsd: 0.01,
        customerPriceUsd: 0.02,
        credits: actualCredits,
        usageAvailable: true,
      };
    },
  };
}

function createReq() {
  const calls = [];

  return {
    calls,
    reserveUsage: async (tool, options) => {
      calls.push(["reserve", tool, options]);
      return { reservationId: "mock-reservation" };
    },
    settleUsage: async (reservation, credits, metadata) => {
      calls.push(["settle", reservation, credits, metadata]);
      return true;
    },
    refundUsage: async (reservation) => {
      calls.push(["refund", reservation]);
      return true;
    },
  };
}

test("successful media operation reserves and settles credits", async () => {
  const req = createReq();

  const response = await executeMediaWithCredits({
    req,
    toolId: "ai-image-generation",
    modelId: "mock/image",
    units: 2,
    operation: async () => ({ imageUrl: "mock://image" }),
    pricing: createPricing(),
  });

  assert.equal(response.result.imageUrl, "mock://image");
  assert.equal(response.usage.credits, 40);
  assert.equal(req.calls.length, 2);
  assert.equal(req.calls[0][0], "reserve");
  assert.equal(req.calls[1][0], "settle");
  assert.equal(req.calls[1][2], 40);
});

test("failed provider operation refunds the reservation", async () => {
  const req = createReq();

  await assert.rejects(
    executeMediaWithCredits({
      req,
      toolId: "ai-image-generation",
      modelId: "mock/image",
      units: 2,
      operation: async () => {
        throw new Error("Mock provider failure");
      },
      pricing: createPricing(),
    }),
    /Mock provider failure/
  );

  assert.equal(req.calls.length, 2);
  assert.equal(req.calls[0][0], "reserve");
  assert.equal(req.calls[1][0], "refund");
});

test("settlement failure does not incorrectly refund a successful provider operation", async () => {
  const req = createReq();
  req.settleUsage = async () => {
    throw new Error("Mock settlement failure");
  };

  await assert.rejects(
    executeMediaWithCredits({
      req,
      toolId: "ai-image-generation",
      modelId: "mock/image",
      units: 2,
      operation: async () => ({ success: true }),
      pricing: createPricing(),
    }),
    /Mock settlement failure/
  );

  assert.equal(req.calls.length, 1);
  assert.equal(req.calls[0][0], "reserve");
});

test("actual usage can be resolved from provider response", async () => {
  const req = createReq();

  const response = await executeMediaWithCredits({
    req,
    toolId: "ai-video-generation",
    modelId: "mock/video",
    units: 5,
    operation: async () => ({ durationSeconds: 3 }),
    getActualUnits: (result) => result.durationSeconds,
    pricing: createPricing({ actualCredits: 25 }),
  });

  assert.equal(response.usage.units, 3);
  assert.equal(response.usage.credits, 25);
});

test("media execution requires the existing credit services", async () => {
  await assert.rejects(
    executeMediaWithCredits({
      req: {},
      toolId: "ai-image-generation",
      modelId: "mock/image",
      units: 1,
      operation: async () => ({}),
      pricing: createPricing(),
    }),
    /credit services are unavailable/
  );
});
