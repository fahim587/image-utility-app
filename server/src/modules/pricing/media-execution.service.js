import {
  calculateUnitReservation,
  calculateActualUnitUsageCredits,
} from "./unit-pricing.registry.js";

export async function executeMediaWithCredits({
  req,
  toolId,
  modelId,
  units,
  operation,
  getActualUnits = () => units,
  pricing = {
    reserve: calculateUnitReservation,
    settle: calculateActualUnitUsageCredits,
  },
}) {
  if (
    !req ||
    typeof req.reserveUsage !== "function" ||
    typeof req.settleUsage !== "function" ||
    typeof req.refundUsage !== "function"
  ) {
    throw new Error("GOOGIZ credit services are unavailable.");
  }

  if (
    typeof operation !== "function" ||
    typeof getActualUnits !== "function" ||
    typeof pricing?.reserve !== "function" ||
    typeof pricing?.settle !== "function"
  ) {
    throw new Error("A valid media operation, pricing service and usage resolver are required.");
  }

  const reservationQuote = pricing.reserve({ modelId, units });

  const pricingSnapshot = Object.freeze({
    type: "unit",
    modelId: reservationQuote.modelId,
    providerId: reservationQuote.providerId,
    unitType: reservationQuote.unitType,
    units: reservationQuote.units,
    pricingVersion: reservationQuote.pricingVersion,
    currency: reservationQuote.currency,
    reservation: reservationQuote,
  });

  const reservation = await req.reserveUsage(toolId, {
    credits: reservationQuote.maximumCredits,
    pricingSnapshot,
  });

  let providerResult;

  try {
    providerResult = await operation();
  } catch (operationError) {
    try {
      const refunded = await req.refundUsage(reservation);

      if (refunded !== true) {
        const error = new Error(
          "Provider failed and credit refund requires reconciliation."
        );
        error.status = 503;
        error.code = "MEDIA_REFUND_PENDING";
        throw error;
      }
    } catch (refundError) {
      if (refundError.code === "MEDIA_REFUND_PENDING") {
        throw refundError;
      }

      const error = new AggregateError(
        [operationError, refundError],
        "Media operation failed and its credit refund also failed."
      );
      error.status = 503;
      error.code = "MEDIA_REFUND_PENDING";
      throw error;
    }

    throw operationError;
  }

  // Provider succeeded. Never refund after this point.
  // Failed settlement leaves the reservation for reconciliation.
  let actualUsage;

  try {
    const actualUnits = getActualUnits(providerResult);

    actualUsage = pricing.settle({
      modelId,
      units: actualUnits,
      reservedUnits: reservationQuote.units,
    });
  } catch (pricingError) {
    const error = new Error(
      "Provider succeeded, but usage pricing requires reconciliation."
    );
    error.status = 503;
    error.code = "MEDIA_PRICING_RECONCILIATION_REQUIRED";
    error.cause = pricingError;
    throw error;
  }

  const settlementMetadata = {
    usageAvailable: true,
    pricingType: "unit",
    providerId: actualUsage.providerId,
    modelId: actualUsage.modelId,
    unitType: actualUsage.unitType,
    units: actualUsage.units,
    providerCostUsd: actualUsage.providerCostUsd,
    customerPriceUsd: actualUsage.customerPriceUsd,
    pricingVersion: actualUsage.pricingVersion,
    pricingSnapshot,
  };

  let settled;

  try {
    settled = await req.settleUsage(
      reservation,
      actualUsage.credits,
      settlementMetadata
    );
  } catch (settlementError) {
    settlementError.status = 503;
    settlementError.code = "MEDIA_SETTLEMENT_PENDING";
    throw settlementError;
  }

  if (settled !== true) {
    const error = new Error(
      "Media credit settlement could not be confirmed."
    );
    error.status = 503;
    error.code = "MEDIA_SETTLEMENT_PENDING";
    throw error;
  }

  return Object.freeze({
    result: providerResult,
    usage: actualUsage,
    settled: true,
  });
}
