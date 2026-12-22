const isValidExpiry = (expiresAt, now) => {
  if (expiresAt == null) return true;

  const timestamp = new Date(expiresAt).getTime();

  return Number.isFinite(timestamp) && timestamp > now.getTime();
};

export const isGrantSpendable = (grant, now = new Date()) => {
  if (!grant || grant.status !== "active") return false;
  if (grant.disputeFrozen === true || grant.revoked === true) return false;

  if (!Number.isSafeInteger(Number(grant.remainingCredits))) return false;
  if (Number(grant.remainingCredits) <= 0) return false;

  return isValidExpiry(grant.expiresAt, now);
};

export const canRestoreGrantAllocation = (grant, now = new Date()) => {
  if (!grant || grant.revoked === true) return false;

  if (!["active", "depleted"].includes(grant.status)) return false;

  return isValidExpiry(grant.expiresAt, now);
};
