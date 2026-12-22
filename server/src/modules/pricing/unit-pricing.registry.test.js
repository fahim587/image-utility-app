import test from "node:test";
import assert from "node:assert/strict";

import {
  UNIT_MODEL_REGISTRY,
  getUnitModelConfig,
  calculateUnitReservation,
  calculateActualUnitUsageCredits,
} from "./unit-pricing.registry.js";

test("media models are registered but disabled without verified provider rates", () => {
  for (const model of Object.values(UNIT_MODEL_REGISTRY)) {
    assert.ok(model.id);
    assert.ok(model.providerId);
    assert.ok(model.unitType);
    assert.equal(model.active, false);
    assert.equal(model.providerUsdPerUnit, null);
  }
});

test("unknown and unconfigured models cannot be used", () => {
  assert.throws(
    () => getUnitModelConfig("unknown/model"),
    { code: "MODEL_NOT_AVAILABLE" }
  );

  assert.throws(
    () => calculateUnitReservation({
      modelId: "fal-ai/flux-schnell",
      units: 1,
    }),
    { code: "MODEL_NOT_AVAILABLE" }
  );
});

test("image model uses per-image units", () => {
  const model = UNIT_MODEL_REGISTRY["fal-ai/flux-schnell"];

  assert.equal(model.unitType, "image");
  assert.equal(model.maxUnits, 4);
});

test("video model uses seconds", () => {
  const model = UNIT_MODEL_REGISTRY["fal-ai/kling-video"];

  assert.equal(model.unitType, "second");
  assert.equal(model.maxUnits, 30);
});

test("audio models use character and minute units", () => {
  assert.equal(
    UNIT_MODEL_REGISTRY["elevenlabs/tts-turbo"].unitType,
    "1000_characters"
  );

  assert.equal(
    UNIT_MODEL_REGISTRY["elevenlabs/scribe"].unitType,
    "minute"
  );
});

test("actual usage cannot exceed reserved units", () => {
  assert.throws(
    () => calculateActualUnitUsageCredits({
      modelId: "fal-ai/flux-schnell",
      units: 2,
      reservedUnits: 1,
    }),
    { code: "MODEL_NOT_AVAILABLE" }
  );
});
