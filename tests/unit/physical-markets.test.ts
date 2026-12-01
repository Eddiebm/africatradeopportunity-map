import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { collectPhysicalPlaces } from "../../lib/intelligence/places.ts";
import { briefsFor } from "../../lib/intelligence/sourced.ts";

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

test("Ghana tomatoes offers sourced Tamale, Paga and Hamile — not invented yards", () => {
  const tomatoes = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "0702 — Tomatoes"),
  );
  const places = collectPhysicalPlaces(tomatoes, "buy");
  const names = places.map((row) => row.name);
  assert.ok(tomatoes.length > 0);
  assert.ok(names.includes("Tamale"));
  assert.ok(names.includes("Paga"));
  assert.ok(names.includes("Hamile"));
  assert.ok(!names.includes("Makola"));
  assert.ok(!names.includes("Agbogbloshie"));
  assert.ok(!names.includes("Ghana Commodity Exchange"));
  assert.ok(places.every((row) => row.when.includes("December–April")));
});

test("unsourced Ghana rice does not invent a physical market", () => {
  const rice = briefsFor("Ghana").filter(
    (card) => (card.stance === "buy" || card.stance === "sell") && cardMatchesCommodity(card, "1006 — Rice"),
  );
  assert.equal(rice.length, 0);
  assert.equal(collectPhysicalPlaces(rice, "buy").length, 0);
  const report = readFileSync(join(root, "app/components/CountryReport.tsx"), "utf8");
  assert.match(report, /We will not invent a market/);
  assert.match(report, /not a live trading floor/);
  assert.doesNotMatch(report, /Makola|Agbogbloshie|Kejetia/);
});
