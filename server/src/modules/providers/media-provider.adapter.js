import { randomUUID } from "node:crypto";
import { getProviderMeta } from "../../../config/providers.registry.js";
import { getUnitModelConfig } from "../pricing/unit-pricing.registry.js";
import { UNIT_MODEL_REGISTRY } from "../pricing/unit-pricing.registry.js";
import { executeMediaWithCredits } from "../pricing/media-execution.service.js";

function createError(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

export function createMediaProviderAdapter({
  providerId,
  mode = "mock",
  timeoutMs = 30000,
} = {}) {
  const provider = getProviderMeta(providerId);

  if (!provider) {
    throw createError("Unknown GOOGIZ provider.", "UNKNOWN_PROVIDER");
  }

  if (mode !== "mock") {
    throw createError(
      "Live provider execution is not enabled in this adapter.",
      "PROVIDER_MODE_UNAVAILABLE"
    );
  }

  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    throw new TypeError("timeoutMs must be a positive safe integer.");
  }

  async function generate({
    modelId,
    input = {},
    units,
    simulation = {},
  } = {}) {
    const model = UNIT_MODEL_REGISTRY[modelId];

    if (!model) {
      throw createError("Unknown media model.", "UNKNOWN_MODEL");
    }

    if (model.providerId !== providerId) {
      throw createError(
        "Media model does not belong to this provider.",
        "PROVIDER_MODEL_MISMATCH"
      );
    }

    if (
      typeof units !== "number" ||
      !Number.isFinite(units) ||
      units <= 0
    ) {
      throw new TypeError("A positive media unit count is required.");
    }

    if (
      simulation.actualUnits !== undefined &&
      (typeof simulation.actualUnits !== "number" ||
        !Number.isFinite(simulation.actualUnits) ||
        simulation.actualUnits <= 0)
    ) {
      throw new TypeError("Invalid simulated actual usage.");
    }

    if (
      simulation.providerCostUsd !== undefined &&
      simulation.providerCostUsd !== null &&
      (typeof simulation.providerCostUsd !== "number" ||
        !Number.isFinite(simulation.providerCostUsd) ||
        simulation.providerCostUsd < 0)
    ) {
      throw new TypeError("Invalid simulated provider cost.");
    }

    const delayMs = simulation.delayMs ?? 0;

    if (!Number.isFinite(delayMs) || delayMs < 0) {
      throw new TypeError("Invalid simulated delay.");
    }

    const operation = new Promise((resolve, reject) => {
      setTimeout(() => {
        if (simulation.fail) {
          reject(
            createError(
              "Simulated provider operation failed.",
              "MOCK_PROVIDER_FAILURE"
            )
          );
          return;
        }

        resolve({
          status: "completed",
          generationId: `mock_${randomUUID()}`,
          providerId,
          modelId,
          mode: "mock",
          mock: true,
          output: null,
          inputAccepted: Boolean(input),
          usage: {
            units: simulation.actualUnits ?? units,
            providerCostUsd: simulation.providerCostUsd ?? null,
            currency: "USD",
          },
        });
      }, delayMs);
    });

    let timeout;

    try {
      return await Promise.race([
        operation,
        new Promise((_, reject) => {
          timeout = setTimeout(
            () =>
              reject(
                createError(
                  "Mock provider operation timed out.",
                  "PROVIDER_TIMEOUT"
                )
              ),
            timeoutMs
          );
        }),
      ]);
    } finally {
      clearTimeout(timeout);
    }
  }

  return Object.freeze({
    providerId,
    mode,
    generate,
  });
}

export function getProviderReadiness({ providerId, modelId } = {}) {
  const provider = getProviderMeta(providerId);

  if (!provider) {
    return Object.freeze({
      ready: false,
      providerId,
      modelId,
      reasons: ["UNKNOWN_PROVIDER"],
    });
  }

  const reasons = [];

  if (provider.status !== "active") {
    reasons.push("PROVIDER_NOT_ACTIVE");
  }

  const apiKey = process.env[provider.apiKeyEnv];

  if (typeof apiKey !== "string" || !apiKey.trim()) {
    reasons.push("PROVIDER_API_KEY_MISSING");
  }

  try {
    const model = getUnitModelConfig(modelId);

    if (model.providerId !== providerId) {
      reasons.push("PROVIDER_MODEL_MISMATCH");
    }
  } catch {
    reasons.push("MODEL_PRICING_NOT_CONFIGURED");
  }

  return Object.freeze({
    ready: reasons.length === 0,
    providerId,
    modelId,
    reasons: Object.freeze(reasons),
  });
}

export function assertLiveProviderReady({ providerId, modelId } = {}) {
  const readiness = getProviderReadiness({ providerId, modelId });

  if (!readiness.ready) {
    const error = new Error(
      `Live provider is not ready: ${readiness.reasons.join(", ")}`
    );
    error.code = "PROVIDER_NOT_READY";
    error.statusCode = 503;
    error.reasons = readiness.reasons;
    throw error;
  }

  return readiness;
}

export async function executeMediaWithProviderCredits({
  req,
  toolId,
  modelId,
  units,
  input = {},
  adapter,
  simulation,
  pricing,
}) {
  if (!adapter || typeof adapter.generate !== "function") {
    throw new TypeError("A valid media provider adapter is required.");
  }

  const model = UNIT_MODEL_REGISTRY[modelId];

  if (!model || model.providerId !== adapter.providerId) {
    throw createError(
      "Provider and media model do not match.",
      "PROVIDER_MODEL_MISMATCH"
    );
  }

  return executeMediaWithCredits({
    req,
    toolId,
    modelId,
    units,
    pricing,
    operation: () =>
      adapter.generate({
        modelId,
        input,
        units,
        simulation,
      }),
    getActualUnits: (result) => result.usage.units,
  });
}
