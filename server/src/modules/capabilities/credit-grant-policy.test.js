import test from "node:test";
import assert from "node:assert/strict";

import {
  isGrantSpendable,
  canRestoreGrantAllocation
} from "./credit-grant-policy.js";

const now = new Date("2026-12-21T12:00:00.000Z");

test("active, valid grant is spendable", () => {
  assert.equal(isGrantSpendable({
    status: "active",
    remainingCredits: 50,
    expiresAt: new Date("2027-01-01T00:00:00.000Z")
  }, now), true);
});

test("frozen grant cannot be spent", () => {
  assert.equal(isGrantSpendable({
    status: "active",
    remainingCredits: 50,
    disputeFrozen: true
  }, now), false);
});

test("revoked grant cannot be spent", () => {
  assert.equal(isGrantSpendable({
    status: "active",
    remainingCredits: 50,
    revoked: true
  }, now), false);
});

test("depleted grant cannot be spent", () => {
  assert.equal(isGrantSpendable({
    status: "depleted",
    remainingCredits: 0
  }, now), false);
});

test("expired grant cannot be spent", () => {
  assert.equal(isGrantSpendable({
    status: "active",
    remainingCredits: 50,
    expiresAt: new Date("2026-12-20T00:00:00.000Z")
  }, now), false);
});

test("valid grant allocation can be restored", () => {
  assert.equal(canRestoreGrantAllocation({
    status: "active",
    remainingCredits: 10,
    expiresAt: new Date("2027-01-01T00:00:00.000Z")
  }, now), true);
});

test("revoked grant allocation cannot be restored", () => {
  assert.equal(canRestoreGrantAllocation({
    status: "depleted",
    remainingCredits: 0,
    revoked: true
  }, now), false);
});

test("expired grant allocation cannot be restored", () => {
  assert.equal(canRestoreGrantAllocation({
    status: "active",
    remainingCredits: 10,
    expiresAt: new Date("2026-12-20T00:00:00.000Z")
  }, now), false);
});

test("dispute-frozen grant allocation can be restored without unfreezing", () => {
  const grant = {
    status: "active",
    remainingCredits: 10,
    disputeFrozen: true
  };

  assert.equal(canRestoreGrantAllocation(grant, now), true);
  assert.equal(grant.disputeFrozen, true);
});
