import {
  CATALOG_STATUSES,
  DEFAULT_CATALOG_POLICY
} from "./catalog.constants.js";

import {
  validateCatalogItem,
  isCatalogItemSellable
} from "./catalog.validation.js";

const catalogItems = new Map();

export function registerCatalogItem(item) {
  const validation = validateCatalogItem(item);

  if (!validation.valid) {
    return { success: false, errors: validation.errors };
  }

  if (catalogItems.has(item.id)) {
    return {
      success: false,
      errors: ["Catalog item ID already exists."]
    };
  }

  const safeItem = Object.freeze({
    ...item,
    name: item.name.trim(),
    currency: item.currency?.toLowerCase(),
    createdAt: new Date().toISOString()
  });

  catalogItems.set(safeItem.id, safeItem);

  return { success: true, item: safeItem };
}

export function getCatalogItem(itemId) {
  if (typeof itemId !== "string") return null;
  return catalogItems.get(itemId) || null;
}

export function listCatalogItems({ includeInactive = false } = {}) {
  return Array.from(catalogItems.values()).filter(
    item => includeInactive || item.status === CATALOG_STATUSES.ACTIVE
  );
}

export function getPublicCatalog() {
  if (!DEFAULT_CATALOG_POLICY.allowPublicListing) return [];

  return listCatalogItems().map(item => ({
    id: item.id,
    name: item.name,
    type: item.type,
    billingInterval: item.billingInterval,
    price: item.price,
    currency: item.currency
  }));
}

export function canPurchaseCatalogItem(itemId) {
  if (!DEFAULT_CATALOG_POLICY.allowCheckout) return false;

  const item = getCatalogItem(itemId);

  return item ? isCatalogItemSellable(item) : false;
}
