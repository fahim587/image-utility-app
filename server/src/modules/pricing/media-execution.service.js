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
    typeof getActualUnits !== "function"
  ) {
    throw new Error("A valid media operation and usage resolver are required.");
  }

  // Calculate the maximum charge before contacting the provider.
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

  // Refund only when the provider operation itself fails.
  try {
    providerResult = await operation();
  } catch (operationError) {
    try {
      await req.refundUsage(reservation);
    } catch (refundError) {
      throw new AggregateError(
        [operationError, refundError],
        "Media operation failed and its credit refund also failed."
      );
    }

    throw operationError;
  }

  // The provider succeeded. Do not refund if settlement fails:
  // the reservation remains available for reconciliation.
  const actualUnits = getActualUnits(providerResult);

  const actualUsage = pricing.settle({
    modelId,
    units: actualUnits,
    reservedUnits: reservationQuote.units,
  });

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
  };

  const settled = await req.settleUsage(
    reservation,
    actualUsage.credits,
    settlementMetadata
  );

  return Object.freeze({
    result: providerResult,
    usage: actualUsage,
    settled,
  });
}
