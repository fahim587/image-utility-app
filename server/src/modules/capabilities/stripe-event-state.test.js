import test from "node:test";
import assert from "node:assert/strict";

import {
  isProcessedStripeEvent,
  hasActiveStripeEventLease,
  buildStripeEventClaimFilter,
  buildStripeEventOwnershipFilter,
} from "./stripe-event-state.js";

const now = new Date("2026-12-21T12:00:00.000Z");

test("recognizes processed events", () => {
  assert.equal(isProcessedStripeEvent({ status: "processed" }), true);
});

test("recognizes legacy processed events without status", () => {
  assert.equal(
    isProcessedStripeEvent({
      processedAt: new Date("2026-12-20T12:00:00.000Z"),
    }),
    true
  );
});

test("does not treat an unprocessed legacy event as successful", () => {
  assert.equal(
    isProcessedStripeEvent({
      processedAt: null,
    }),
    false
  );
});

test("does not treat failed events as processed", () => {
  assert.equal(isProcessedStripeEvent({ status: "failed" }), false);
});

test("recognizes an active processing lease", () => {
  assert.equal(
    hasActiveStripeEventLease({
      status: "processing",
      leaseUntil: new Date("2026-12-21T12:05:00.000Z"),
    }, now),
    true
  );
});

test("treats an expired lease as inactive", () => {
  assert.equal(
    hasActiveStripeEventLease({
      status: "processing",
      leaseUntil: new Date("2026-12-21T11:59:59.000Z"),
    }, now),
    false
  );
});

test("builds the atomic claim filter with failed, expired and legacy states", () => {
  assert.deepEqual(
    buildStripeEventClaimFilter({ _id: "event-document-id" }, now),
    {
      _id: "event-document-id",
      $or: [
        { status: "failed" },
        {
          status: "processing",
          $or: [
            { leaseUntil: null },
            { leaseUntil: { $lte: now } },
          ],
        },
        {
          status: { $exists: false },
          processedAt: null,
        },
      ],
    }
  );
});

test("ownership filter requires the exact claim token", () => {
  assert.deepEqual(
    buildStripeEventOwnershipFilter("evt_123", "owner-token"),
    {
      eventId: "evt_123",
      status: "processing",
      claimToken: "owner-token",
    }
  );
});
