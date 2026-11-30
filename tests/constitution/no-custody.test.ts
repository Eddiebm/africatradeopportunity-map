import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { CHECKOUT_STATUS, FIRST_SKU_PRICE_USD, POSITIONING } from "../../lib/reports/sku.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

test("planned SKU price is a number and checkout is declared not live", () => {
  assert.equal(typeof FIRST_SKU_PRICE_USD, "number");
  assert.ok(FIRST_SKU_PRICE_USD > 0);
  assert.match(CHECKOUT_STATUS, /not live/i);
  assert.match(CHECKOUT_STATUS, /digital report/i);
});

test("terms and home copy keep funds at the trader's bank", () => {
  const terms = readFileSync(join(root, "app/terms/page.tsx"), "utf8");
  const home = readFileSync(join(root, "app/page.tsx"), "utf8");
  assert.match(terms, /does not hold trade funds/i);
  assert.match(home, /not escrow/i);
  assert.doesNotMatch(POSITIONING, /escrow agent/i);
});

test("no Stripe charge path exists until the owner authorizes it", () => {
  const sku = readFileSync(join(root, "lib/reports/sku.ts"), "utf8");
  assert.doesNotMatch(sku, /stripe\.charges|checkout\.sessions\.create/);
});
