import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { hs2Catalog } from "../../lib/hs-catalog.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

function productDisplayName(product: string): string {
  return product.includes(" — ") ? product.split(" — ")[1] : product || "Shipment";
}

function cardMatchesCommodity(card: { product: string; hsCode: string }, selected: string): boolean {
  if (!selected) return true;
  const display = productDisplayName(selected);
  if (card.product === selected || card.product === display) return true;
  if (card.product.toLowerCase() === display.toLowerCase()) return true;
  const hs = selected.match(/^\d{2,6}/)?.[0];
  if (!hs) return false;
  return card.hsCode === hs || card.hsCode.startsWith(hs) || hs.startsWith(card.hsCode);
}

test("HS catalog covers chapters 01–97 except reserved 77", () => {
  assert.equal(hs2Catalog.length, 96);
  assert.equal(hs2Catalog[0][0], "01");
  assert.equal(hs2Catalog.at(-1)?.[0], "97");
  assert.ok(!hs2Catalog.some(([code]) => code === "77"));
});

test("home and report pickers offer the full commodity catalog", () => {
  const commodities = readFileSync(join(root, "lib/commodities.ts"), "utf8");
  const page = readFileSync(join(root, "app/page.tsx"), "utf8");
  const report = readFileSync(join(root, "app/components/CountryReport.tsx"), "utf8");
  assert.match(commodities, /PRODUCT_OPTIONS/);
  assert.match(commodities, /group: "all"/);
  assert.match(page, /All commodities/);
  assert.match(page, /commodityOptions/);
  assert.match(report, /All commodities/);
  assert.match(report, /cardMatchesCommodity/);
});

test("unsourced commodity does not match a sourced card", () => {
  const tomato = { product: "Tomatoes", hsCode: "0702" };
  assert.equal(cardMatchesCommodity(tomato, "0702 — Tomatoes"), true);
  assert.equal(cardMatchesCommodity(tomato, "1006 — Rice"), false);
  const commodities = readFileSync(join(root, "lib/commodities.ts"), "utf8");
  assert.match(commodities, /export function sourcedCommoditySelected/);
});
