import test from "node:test";
import assert from "node:assert/strict";

import {
  registerCatalogItem,
  getCatalogItem,
  listCatalogItems,
  getPublicCatalog,
  canPurchaseCatalogItem,
} from "./catalog.service.js";

import {
  CATALOG_ITEM_TYPES,
  CATALOG_STATUSES,
  BILLING_INTERVALS,
} from "./catalog.constants.js";

test("rejects invalid catalog items", () => {
  const result = registerCatalogItem({});
  assert.equal(result.success, false);
});

test("registers a valid draft subscription", () => {
  const result = registerCatalogItem({
    id: "test-subscription",
    name: "Test Subscription",
    type: CATALOG_ITEM_TYPES.SUBSCRIPTION,
    status: CATALOG_STATUSES.DRAFT,
    billingInterval: BILLING_INTERVALS.MONTH,
  });

  assert.equal(result.success, true);
  assert.equal(getCatalogItem("test-subscription").name, "Test Subscription");
});

test("rejects duplicate catalog IDs", () => {
  const result = registerCatalogItem({
    id: "test-subscription",
    name: "Duplicate",
    type: CATALOG_ITEM_TYPES.SUBSCRIPTION,
    status: CATALOG_STATUSES.DRAFT,
    billingInterval: BILLING_INTERVALS.MONTH,
  });

  assert.equal(result.success, false);
});

test("does not expose draft products publicly", () => {
  assert.equal(
    getPublicCatalog().some((item) => item.id === "test-subscription"),
    false
  );
});

test("checkout remains disabled", () => {
  assert.equal(canPurchaseCatalogItem("test-subscription"), false);
});

test("unknown products cannot be purchased", () => {
  assert.equal(canPurchaseCatalogItem("unknown-product"), false);
});
