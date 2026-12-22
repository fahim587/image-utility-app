import test from "node:test";
import assert from "node:assert/strict";
import { resolveEntitlement } from "./entitlement.service.js";

const user = (plan = "free") => ({
  _id: "test-user-001",
  plan,
  isPro: plan === "pro"
});

test("rejects requests without an authenticated user", () => {
  const result = resolveEntitlement({ user: null });
  assert.equal(result.allowed, false);
  assert.equal(result.status, 401);
});

test("rejects unknown tools", () => {
  const result = resolveEntitlement({
    user: user("pro"),
    toolId: "unknown-test-tool"
  });
  assert.equal(result.allowed, false);
  assert.equal(result.code, "TOOL_NOT_REGISTERED");
});

test("rejects unknown features", () => {
  const result = resolveEntitlement({
    user: user("pro"),
    featureId: "unknown-test-feature"
  });
  assert.equal(result.allowed, false);
  assert.equal(result.code, "FEATURE_NOT_REGISTERED");
});

test("rejects disabled capabilities", () => {
  const result = resolveEntitlement({
    user: user("studio"),
    featureId: "studio_workspace"
  });
  assert.equal(result.allowed, false);
  assert.equal(result.code, "CAPABILITY_DISABLED");
});

test("does not allow Free users to access AI generation", () => {
  const result = resolveEntitlement({
    user: user("free"),
    toolId: "ai-content-writer"
  });
  assert.equal(result.allowed, false);
  assert.equal(result.code, "PLAN_UPGRADE_REQUIRED");
});

test("allows Pro users to access a registered AI tool with valid credits", () => {
  const result = resolveEntitlement({
    user: user("pro"),
    toolId: "ai-content-writer"
  });
  assert.equal(result.allowed, true);
  assert.equal(result.isAiTool, true);
  assert.equal(result.requiredCredits, 1);
  assert.equal(result.dailyLimit, 500);
});

test("rejects zero AI credit cost", () => {
  const result = resolveEntitlement({
    user: user("pro"),
    toolId: "ai-content-writer",
    creditCost: 0
  });
  assert.equal(result.allowed, false);
  assert.equal(result.code, "INVALID_CREDIT_COST");
});

test("allows basic processing for Free users", () => {
  const result = resolveEntitlement({
    user: user("free")
  });
  assert.equal(result.allowed, true);
  assert.equal(result.plan, "free");
  assert.equal(result.isAiTool, false);
});
