import assert from "node:assert/strict";
import test from "node:test";
import { costOffersForSelection } from "../../lib/intelligence/cost-offers.ts";
import { selectionCoverage } from "../../lib/intelligence/coverage.ts";
import { briefsFor } from "../../lib/intelligence/sourced.ts";

function cardMatchesCommodity(card: { product: string; hsCode: string }, selected: string): boolean {
  if (!selected) return true;
  const display = selected.includes(" — ") ? selected.split(" — ")[1] : selected;
  if (card.product === selected || card.product === display) return true;
  if (card.product.toLowerCase() === display.toLowerCase()) return true;
  const hs = selected.match(/^\d{2,6}/)?.[0];
  if (!hs) return false;
  return card.hsCode === hs || card.hsCode.startsWith(hs) || hs.startsWith(card.hsCode);
}

test("Ghana rice coverage lists holes and does not invent origins or prices", () => {
  const rice = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "1006 — Rice"),
  );
  assert.equal(rice.length, 0);
  const offers = costOffersForSelection(rice, "1006", "Ghana");
  const report = selectionCoverage({
    home: "Ghana",
    product: "1006 — Rice",
    originCount: 0,
    cards: rice,
    offers,
  });
  const byField = Object.fromEntries(report.rows.map((row) => [row.field, row]));
  assert.equal(byField.origins.status, "missing");
  assert.equal(byField.season.status, "missing");
  assert.equal(byField.papers.status, "missing");
  assert.equal(byField.prices.status, "missing");
  assert.equal(byField.costs.status, "present");
  assert.match(byField.costs.detail, /CET\/VAT schedule percents/);
  assert.equal(report.willNotInvent, "We will not invent.");
  assert.ok(offers.every((offer) => offer.amountMinor == null));
  assert.ok(offers.some((offer) => offer.ratePct === 10));
  assert.ok(offers.some((offer) => offer.display.includes("Ghana VAT 15%")));
});

test("Ghana tomatoes coverage has Burkina origins and season, not invented dollars", () => {
  const tomatoes = briefsFor("Ghana").filter(
    (card) => card.stance === "buy" && cardMatchesCommodity(card, "0702 — Tomatoes"),
  );
  assert.ok(tomatoes.length > 0);
  const offers = costOffersForSelection(tomatoes, "0702", "Ghana");
  const report = selectionCoverage({
    home: "Ghana",
    product: "0702 — Tomatoes",
    originCount: 1,
    cards: tomatoes,
    offers,
  });
  const byField = Object.fromEntries(report.rows.map((row) => [row.field, row]));
  assert.equal(byField.origins.status, "present");
  assert.equal(byField.season.status, "present");
  assert.equal(byField.papers.status, "present");
  assert.equal(byField.costs.status, "present");
  assert.ok(offers.every((offer) => offer.amountMinor == null));
});
