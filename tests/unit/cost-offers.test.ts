import assert from "node:assert/strict";
import test from "node:test";
import {
  costOffersForSelection,
  costStackLines,
  recordedCustomsAverageOffer,
  RECORDED_UV_DISCLAIMER,
  RECORDED_UV_LABEL,
  sourcedCostOffers,
  unsourcedMoneyLines,
} from "../../lib/intelligence/cost-offers.ts";
import { briefsFor } from "../../lib/intelligence/sourced.ts";
import { WORKSHEET_LINES } from "../../lib/landed-cost.ts";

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

test("Ghana tomatoes offer CET/VAT schedules, never a filled dollar or 2106 profit", () => {
  const tomatoes = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "0702 — Tomatoes"),
  );
  assert.ok(tomatoes.length > 0, "Ghana tomatoes must stay a sourced buy corridor");
  const offers = sourcedCostOffers(tomatoes);
  assert.ok(
    offers.some((offer) => offer.line === "border" && offer.ratePct === 35 && offer.amountMinor == null),
    "HS 0702 CET 35% is official schedule, not a dollar fill",
  );
  assert.ok(
    offers.some((offer) => offer.display.includes("Ghana VAT 15%") && offer.amountMinor == null),
    "Ghana VAT schedule may be offered; it is not a landed-cost dollar",
  );
  assert.ok(offers.every((offer) => offer.amountMinor == null));
  assert.deepEqual(unsourcedMoneyLines(offers), [...WORKSHEET_LINES]);
  const blob = JSON.stringify(offers);
  assert.doesNotMatch(blob, /2106/);
  assert.doesNotMatch(blob, /11200/);
  assert.doesNotMatch(blob, /17600/);
  assert.doesNotMatch(blob, /you can buy at this price/i);
  const stack = costStackLines(offers);
  const byId = Object.fromEntries(stack.map((line) => [line.id, line]));
  assert.equal(byId.border.kind, "offered");
  assert.equal(byId.buy.kind, "hole");
  assert.equal(byId.sell.kind, "hole");
  assert.equal(byId.freight.kind, "hole");
  assert.equal(byId.loss.kind, "hole");
  assert.equal(byId.finance.kind, "hole");
  assert.match(byId.freight.gap || "", /We do not have freight for this corridor — that is the gap/);
  assert.match(byId.buy.gap || "", /not a buy price/);
});

test("Ghana rice unsourced path has no corridor and no invented cost offers", () => {
  const rice = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "1006 — Rice"),
  );
  assert.equal(rice.length, 0);
  const offers = sourcedCostOffers(rice);
  assert.equal(offers.length, 0);
  assert.deepEqual(unsourcedMoneyLines(offers), [...WORKSHEET_LINES]);
  assert.ok(costStackLines(offers).every((line) => line.kind === "hole"));
  const scheduled = costOffersForSelection(rice, "1006", "Ghana");
  assert.ok(scheduled.every((offer) => offer.amountMinor == null));
  assert.ok(scheduled.some((offer) => offer.ratePct === 10 && offer.display.includes("ECOWAS CET")));
});

test("empty cards do not invent a $0 landed offer", () => {
  const offers = sourcedCostOffers([]);
  assert.equal(offers.length, 0);
  assert.ok(offers.every((offer) => offer.amountMinor == null));
});

test("Comtrade unit value is labeled recorded customs average, never a buy price", () => {
  const offer = recordedCustomsAverageOffer({
    id: "uv:test",
    line: "buy",
    usdPerKg: 0.84,
    hsCode: "0702",
    origin: "Burkina Faso",
    destination: "Ghana",
    period: "2024",
    sourceName: "UN Comtrade preview",
    sourceUrl: "https://comtradeplus.un.org/",
  });
  assert.equal(offer.amountMinor, null);
  assert.ok(offer.display.includes(RECORDED_UV_LABEL));
  assert.ok(offer.display.includes(RECORDED_UV_DISCLAIMER));
  assert.match(offer.display, /Not a supplier quote, not a buy price/);
  assert.doesNotMatch(offer.display, /you can buy at this price/i);
  assert.doesNotMatch(JSON.stringify(offer), /2106/);
  const stack = costStackLines([offer]);
  assert.equal(stack.find((line) => line.id === "buy")?.kind, "offered");
  assert.deepEqual(unsourcedMoneyLines([offer]), [...WORKSHEET_LINES]);
});
