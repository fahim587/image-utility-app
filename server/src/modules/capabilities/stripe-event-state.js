export function isProcessedStripeEvent(eventRecord) {
  return Boolean(
    eventRecord &&
    (
      eventRecord.status === "processed" ||
      (!eventRecord.status && eventRecord.processedAt)
    )
  );
}

export function hasActiveStripeEventLease(eventRecord, now = new Date()) {
  return Boolean(
    eventRecord &&
    eventRecord.status === "processing" &&
    eventRecord.leaseUntil &&
    new Date(eventRecord.leaseUntil) > now
  );
}

export function buildStripeEventClaimFilter(eventRecord, now = new Date()) {
  return {
    _id: eventRecord._id,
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
  };
}

export function buildStripeEventOwnershipFilter(eventId, claimToken) {
  return {
    eventId,
    status: "processing",
    claimToken,
  };
}
