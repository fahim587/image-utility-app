import test from "node:test";
import assert from "node:assert/strict";

import {
  createMediaProviderAdapter,
  executeMediaWithProviderCredits,
  getProviderReadiness,
  assertLiveProviderReady,
} from "./media-provider.adapter.js";

test("creates mock adapters for registered media providers", () => {
  for (const providerId of ["fal", "elevenlabs", "openrouter"]) {
    const adapter = createMediaProviderAdapter({ providerId });
    assert.equal(adapter.providerId, providerId);
    assert.equal(adapter.mode, "mock");
  }
});

test("rejects unknown providers and live mode", () => {
  assert.throws(
    () => createMediaProviderAdapter({ providerId: "unknown" }),
    (error) => error.code === "UNKNOWN_PROVIDER"
  );

  assert.throws(
    () => createMediaProviderAdapter({
      providerId: "fal",
      mode: "live",
    }),
    (error) => error.code === "PROVIDER_MODE_UNAVAILABLE"
  );
});

test("mock image generation returns a clearly marked mock result", async () => {
  const adapter = createMediaProviderAdapter({ providerId: "fal" });

  const result = await adapter.generate({
    modelId: "fal-ai/flux-schnell",
    input: { prompt: "test image" },
    units: 2,
  });

  assert.equal(result.status, "completed");
  assert.equal(result.mock, true);
  assert.equal(result.mode, "mock");
  assert.equal(result.providerId, "fal");
  assert.equal(result.usage.units, 2);
  assert.equal(result.output, null);
  assert.ok(result.generationId.startsWith("mock_"));
});

test("rejects provider and model mismatch", async () => {
  const adapter = createMediaProviderAdapter({
    providerId: "elevenlabs",
  });

  await assert.rejects(
    () =>
      adapter.generate({
        modelId: "fal-ai/flux-schnell",
        units: 1,
      }),
    (error) => error.code === "PROVIDER_MODEL_MISMATCH"
  );
});

test("simulates provider failures", async () => {
  const adapter = createMediaProviderAdapter({ providerId: "fal" });

  await assert.rejects(
    () =>
      adapter.generate({
        modelId: "fal-ai/flux-schnell",
        units: 1,
        simulation: { fail: true },
      }),
    (error) => error.code === "MOCK_PROVIDER_FAILURE"
  );
});

test("simulates provider timeouts", async () => {
  const adapter = createMediaProviderAdapter({
    providerId: "fal",
    timeoutMs: 10,
  });

  await assert.rejects(
    () =>
      adapter.generate({
        modelId: "fal-ai/flux-schnell",
        units: 1,
        simulation: { delayMs: 100 },
      }),
    (error) => error.code === "PROVIDER_TIMEOUT"
  );
});

test("rejects invalid usage and simulation values", async () => {
  const adapter = createMediaProviderAdapter({ providerId: "fal" });

  await assert.rejects(
    () =>
      adapter.generate({
        modelId: "fal-ai/flux-schnell",
        units: 0,
      }),
    /positive media unit/
  );

  await assert.rejects(
    () =>
      adapter.generate({
        modelId: "fal-ai/flux-schnell",
        units: 1,
        simulation: { actualUnits: -1 },
      }),
    /Invalid simulated actual usage/
  );
});

test("provider adapter integrates with shared credit reservation and settlement", async () => {
  const calls = [];

  const req = {
    reserveUsage: async (toolId, options) => {
      calls.push(["reserve", toolId, options.credits]);
      return { transactionId: "mock-transaction" };
    },
    settleUsage: async (reservation, credits, metadata) => {
      calls.push(["settle", credits, metadata]);
      return true;
    },
    refundUsage: async () => {
      calls.push(["refund"]);
      return true;
    },
  };

  const adapter = createMediaProviderAdapter({ providerId: "fal" });

  const pricing = {
    reserve: ({ modelId, units }) => ({
      modelId,
      providerId: "fal",
      unitType: "image",
      units,
      pricingVersion: "mock-v1",
      currency: "USD",
      maximumCredits: 10,
    }),
    settle: ({ modelId, units, reservedUnits }) => {
      assert.ok(units <= reservedUnits);
      return {
        modelId,
        providerId: "fal",
        unitType: "image",
        units,
        pricingVersion: "mock-v1",
        providerCostUsd: 0.002,
        customerPriceUsd: 0.0045,
        credits: 5,
      };
    },
  };

  const result = await executeMediaWithProviderCredits({
    req,
    toolId: "ai-image-generation",
    modelId: "fal-ai/flux-schnell",
    units: 2,
    adapter,
    pricing,
    simulation: { actualUnits: 1 },
  });

  assert.equal(result.result.mock, true);
  assert.equal(result.usage.units, 1);
  assert.equal(result.settled, true);

  assert.equal(calls[0][0], "reserve");
  assert.equal(calls[0][2], 10);
  assert.equal(calls[1][0], "settle");
  assert.equal(calls[1][1], 5);
  assert.equal(calls[1][2].pricingType, "unit");
  assert.equal(calls[1][2].providerId, "fal");
});

test("provider failure refunds the credit reservation", async () => {
  const calls = [];

  const req = {
    reserveUsage: async () => ({ transactionId: "mock-failure" }),
    settleUsage: async () => {
      calls.push("settle");
      return true;
    },
    refundUsage: async () => {
      calls.push("refund");
      return true;
    },
  };

  const adapter = createMediaProviderAdapter({ providerId: "fal" });

  const pricing = {
    reserve: ({ modelId, units }) => ({
      modelId,
      providerId: "fal",
      unitType: "image",
      units,
      pricingVersion: "mock-v1",
      currency: "USD",
      maximumCredits: 10,
    }),
    settle: () => {
      throw new Error("Should not settle failed provider operations.");
    },
  };

  await assert.rejects(
    () =>
      executeMediaWithProviderCredits({
        req,
        toolId: "ai-image-generation",
        modelId: "fal-ai/flux-schnell",
        units: 1,
        adapter,
        pricing,
        simulation: { fail: true },
      }),
    (error) => error.code === "MOCK_PROVIDER_FAILURE"
  );

  assert.deepEqual(calls, ["refund"]);
});


test("live readiness rejects registered but inactive providers", () => {
  const readiness = getProviderReadiness({
    providerId: "fal",
    modelId: "fal-ai/flux-schnell",
  });

  assert.equal(readiness.ready, false);
  assert.ok(readiness.reasons.includes("PROVIDER_NOT_ACTIVE"));
  assert.ok(readiness.reasons.includes("PROVIDER_API_KEY_MISSING"));
  assert.ok(readiness.reasons.includes("MODEL_PRICING_NOT_CONFIGURED"));
});

test("live readiness rejects unknown providers", () => {
  const readiness = getProviderReadiness({
    providerId: "unknown",
    modelId: "unknown-model",
  });

  assert.equal(readiness.ready, false);
  assert.deepEqual(readiness.reasons, ["UNKNOWN_PROVIDER"]);
});

test("live execution readiness throws a safe 503 error", () => {
  assert.throws(
    () =>
      assertLiveProviderReady({
        providerId: "fal",
        modelId: "fal-ai/flux-schnell",
      }),
    (error) =>
      error.code === "PROVIDER_NOT_READY" &&
      error.statusCode === 503 &&
      error.reasons.includes("PROVIDER_NOT_ACTIVE")
  );
});
