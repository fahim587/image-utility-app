import mongoose from "mongoose";
import { expireCreditGrants } from "./credit-grants.service.js";

let intervalHandle = null;
let isRunning = false;

const runExpirySweep = async () => {
  if (isRunning || mongoose.connection.readyState !== 1) return;

  isRunning = true;

  try {
    const result = await expireCreditGrants();

    if (result.expiredCount > 0) {
      console.log(
        `[Credit Expiry] Expired ${result.expiredCount} grants; ${result.expiredCredits} credits.`
      );
    }
  } catch (error) {
    console.error("[Credit Expiry] Sweep failed:", error);
  } finally {
    isRunning = false;
  }
};

export const startCreditExpiryScheduler = () => {
  if (intervalHandle) return;

  console.log("[Credit Expiry] Scheduler started.");
  void runExpirySweep();

  intervalHandle = setInterval(() => {
    void runExpirySweep();
  }, 60_000);

  intervalHandle.unref?.();
};
