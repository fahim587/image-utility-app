import {
  CATALOG_ITEM_TYPES,
  CATALOG_STATUSES,
  BILLING_INTERVALS,
  SUPPORTED_CURRENCIES
} from "./catalog.constants.js";

const VALID_TYPES = new Set(Object.values(CATALOG_ITEM_TYPES));
const VALID_STATUSES = new Set(Object.values(CATALOG_STATUSES));
const VALID_INTERVALS = new Set(Object.values(BILLING_INTERVALS));
const VALID_CURRENCIES = new Set(SUPPORTED_CURRENCIES);

export function validateCatalogItem(item) {
  const errors = [];

  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return {
      valid: false,
      errors: ["Catalog item must be an object."]
    };
  }

  if (
    typeof item.id !== "string" ||
    !/^[a-z0-9][a-z0-9._-]*$/.test(item.id)
  ) {
    errors.push("A valid lowercase catalog ID is required.");
  }

  if (typeof item.name !== "string" || !item.name.trim()) {
    errors.push("A product name is required.");
  }

  if (!VALID_TYPES.has(item.type)) {
    errors.push("Invalid catalog item type.");
  }

  if (!VALID_STATUSES.has(item.status)) {
    errors.push("Invalid catalog status.");
  }

  if (!VALID_INTERVALS.has(item.billingInterval)) {
    errors.push("Invalid billing interval.");
  }

  if (
    item.price !== undefined &&
    (!Number.isSafeInteger(item.price) || item.price < 0)
  ) {
    errors.push("Price must be a non-negative integer.");
  }

  if (
    item.currency !== undefined &&
    (
      typeof item.currency !== "string" ||
      !VALID_CURRENCIES.has(item.currency.toLowerCase())
    )
  ) {
    errors.push("Unsupported currency.");
  }

  if (item.status === CATALOG_STATUSES.ACTIVE) {
    if (item.price === undefined || item.currency === undefined) {
      errors.push("Active products require price and currency.");
    }

    if (
      item.type === CATALOG_ITEM_TYPES.SUBSCRIPTION &&
      ![BILLING_INTERVALS.MONTH, BILLING_INTERVALS.YEAR]
        .includes(item.billingInterval)
    ) {
      errors.push("Subscriptions require month or year billing.");
    }

    if (
      item.type !== CATALOG_ITEM_TYPES.SUBSCRIPTION &&
      item.billingInterval !== BILLING_INTERVALS.ONE_TIME
    ) {
      errors.push("One-time products require one_time billing.");
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function isCatalogItemSellable(item) {
  const result = validateCatalogItem(item);

  if (!result.valid) return false;
  if (item.status !== CATALOG_STATUSES.ACTIVE) return false;
  if (item.price <= 0) return false;

  return true;
}
