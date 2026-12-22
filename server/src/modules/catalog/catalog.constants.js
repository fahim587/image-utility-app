export const CATALOG_ITEM_TYPES = Object.freeze({
  SUBSCRIPTION: "subscription",
  CREDIT_TOPUP: "credit_topup",
  ADDON: "addon",
});

export const CATALOG_STATUSES = Object.freeze({
  DRAFT: "draft",
  ACTIVE: "active",
  ARCHIVED: "archived",
});

export const BILLING_INTERVALS = Object.freeze({
  NONE: "none",
  MONTH: "month",
  YEAR: "year",
  ONE_TIME: "one_time",
});

export const SUPPORTED_CURRENCIES = Object.freeze([
  "usd",
  "eur",
  "gbp",
  "bdt",
]);

export const DEFAULT_CATALOG_POLICY = Object.freeze({
  allowPublicListing: true,
  allowCheckout: false,
  requireServerPrice: true,
  requireStripePriceForPaidItems: true,
});
