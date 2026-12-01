import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { CHECKOUT_STATUS, DESK_ACCESS_COPY, FIRST_SKU_PRICE_USD, POSITIONING } from "../../lib/reports/sku.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

function walkAppSource(dir = join(root, "app"), out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkAppSource(full, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) out.push(full);
  }
  return out;
}

test("planned SKU price is a number and checkout is declared not live", () => {
  assert.equal(typeof FIRST_SKU_PRICE_USD, "number");
  assert.ok(FIRST_SKU_PRICE_USD > 0);
  assert.match(CHECKOUT_STATUS, /not live/i);
  assert.match(CHECKOUT_STATUS, /digital report/i);
  assert.match(CHECKOUT_STATUS, /the desk is free/i);
  assert.match(CHECKOUT_STATUS, /do not ask for 79 dollars/i);
  assert.match(DESK_ACCESS_COPY, /the desk is free/i);
  assert.doesNotMatch(DESK_ACCESS_COPY, /\$79|\$149|79 dollars|149 dollars/i);
});

test("terms and home copy keep funds at the trader's bank", () => {
  const terms = readFileSync(join(root, "app/terms/page.tsx"), "utf8");
  const home = readFileSync(join(root, "app/page.tsx"), "utf8");
  const hub = readFileSync(join(root, "app/components/DeskHub.tsx"), "utf8");
  const importer = readFileSync(join(root, "app/components/CountryReport.tsx"), "utf8");
  assert.match(terms, /does not hold trade funds/i);
  assert.match(home, /not escrow/i);
  assert.match(hub, /does not hold trade funds/i);
  assert.match(hub, /Not escrow/);
  assert.match(importer, /do not hold trade funds/i);
  assert.match(importer, /Not escrow/);
  assert.doesNotMatch(POSITIONING, /escrow agent/i);
});

test("no Stripe charge path exists until the owner authorizes it", () => {
  const sku = readFileSync(join(root, "lib/reports/sku.ts"), "utf8");
  assert.doesNotMatch(sku, /stripe\.charges|checkout\.sessions\.create/);
});

test("user-facing app copy does not advertise $79 or $149", () => {
  const advertised = /\$79|\$149|79 dollars|149 dollars|FIRST_SKU_PRICE_USD|BUNDLE_PRICE_USD/;
  for (const file of walkAppSource()) {
    const src = readFileSync(file, "utf8");
    assert.doesNotMatch(
      src,
      advertised,
      `${relative(root, file)} must not show or interpolate the rejected USD SKU`,
    );
  }
  assert.doesNotMatch(POSITIONING, advertised);
  assert.doesNotMatch(DESK_ACCESS_COPY, advertised);
});
