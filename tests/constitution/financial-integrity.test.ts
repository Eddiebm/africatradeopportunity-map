import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { estimateDealEconomics, estimateWorksheetEconomics, parseWorksheetField } from "../../lib/landed-cost.ts";
import { goodsTotalFromQuote, toMinorUnits } from "../../lib/money.ts";
import { assemblePack } from "../../lib/prices/assemble.ts";
import { REFERENCE_LANES } from "../../lib/prices/lanes.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

test("tomato Burkina→Ghana seed is not a live bid: hardcoded 11200/17600 must not fallback", () => {
  const lanes = read("lib/prices/lanes.ts");
  const assemble = read("lib/prices/assemble.ts");
  assert.match(lanes, /product: "0702 — Tomatoes"/);
  assert.doesNotMatch(lanes, /buy: 11200/);
  assert.doesNotMatch(lanes, /sell: 17600/);
  assert.doesNotMatch(
    assemble,
    /allowFallbackGoods:\s*true/,
    "D-PRICE-001: assembleLane must not ship invented USD when Comtrade is missing",
  );
});

test("reproduced tomato profit 2106 / 12% is the forbidden fallback arithmetic", () => {
  const buy = 11200;
  const sell = 17600;
  const freight = 1950;
  const border = 650;
  const finance = 350;
  const lossPct = 12;
  const spoilage = (buy * lossPct) / 100;
  const landed = buy + freight + border + finance + spoilage;
  const profit = sell - landed;
  assert.equal(spoilage, 1344);
  assert.equal(landed, 15494);
  assert.equal(profit, 2106);
  assert.equal(Math.round((profit / sell) * 1000) / 10, 12);
});

test("deal room does not coerce missing cost lines to 0", () => {
  const src = read("app/deal/[id]/page.tsx");
  assert.doesNotMatch(src, /cost\?\.supplierCost \|\| 0/, "D-COST-001: unknown supplier cost is not $0");
  assert.doesNotMatch(src, /cost\?\.freight \|\| 0/, "D-COST-001: unknown freight is not $0");
  assert.doesNotMatch(src, /cost\?\.expectedRevenue \|\| 0/, "D-COST-001: unknown revenue is not $0");
});

test("unknown cost components are excluded and do not yield $0 profit", () => {
  const empty = estimateDealEconomics({});
  assert.equal(empty.profit, null);
  assert.equal(empty.landed, null);
  assert.equal(empty.revenue, null);
  assert.ok(empty.excluded.includes("freight"));
  assert.ok(empty.excluded.includes("insurance"));
  assert.equal(empty.knowledge, "missing");

  const zeros = estimateDealEconomics({
    supplierCost: 0,
    freight: 0,
    expectedRevenue: 0,
    insurance: 0,
    inspection: 0,
  });
  assert.equal(zeros.profit, null);
  assert.ok(zeros.excluded.includes("insurance"));

  const partial = estimateDealEconomics({
    supplierCost: 10000,
    expectedRevenue: 15000,
    freight: 800,
    insurance: 0,
    inspection: 0,
  });
  assert.equal(partial.profit, null);
  assert.equal(partial.landed, 10800);
  assert.ok(partial.excluded.includes("insurance"));
  assert.equal(partial.knowledge, "not-yet-known");

  const complete = estimateDealEconomics({
    supplierCost: 10000,
    freight: 800,
    borderTaxes: 500,
    inspection: 50,
    insurance: 40,
    financeFx: 100,
    lossPercent: 2,
    contingency: 10,
    expectedRevenue: 15000,
  });
  assert.equal(complete.excluded.length, 0);
  assert.equal(complete.landed, 11700);
  assert.equal(complete.profit, 3300);
  assert.equal(complete.knowledge, "supplied-unverified");
});

test("quotes do not store goodsTotal as an IEEE float product", () => {
  const src = read("app/api/quotes/route.ts");
  assert.doesNotMatch(src, /goodsTotal:\s*unitPrice \* quantity/, "D-MONEY-001: use integer minor units");
  assert.doesNotMatch(src, /Number\(body\.unitPrice \|\| 0\)/, "D-MONEY-001: missing unit price is not silent $0");
  assert.doesNotMatch(src, /Number\(body\.quantity \|\| 0\)/, "D-MONEY-001: missing quantity is not silent 0");
  assert.match(src, /goodsTotalFromQuote/, "D-MONEY-001: quotes must go through integer minor-unit total");
});

test("missing unit price or quantity does not invent a goods total", () => {
  const missingPrice = goodsTotalFromQuote("", 10);
  assert.equal(missingPrice.status, "unknown");
  const missingQty = goodsTotalFromQuote(1200, "");
  assert.equal(missingQty.status, "unknown");
  const zeroed = goodsTotalFromQuote(0, 0);
  assert.equal(zeroed.status, "unknown");
  const known = goodsTotalFromQuote(11200.1, 18.5);
  assert.equal(known.status, "known");
  if (known.status === "known") {
    assert.equal(known.minor, Math.round((toMinorUnits(11200.1) ?? 0) * 18.5));
    assert.equal(known.major, known.minor / 100);
  }
});

test("worksheet economics use integer minor units, not IEEE goods arithmetic", () => {
  const src = read("lib/landed-cost.ts");
  assert.match(src, /toMinorUnits/, "D-MONEY-001: estimateWorksheetEconomics must use integer minor units");
  assert.match(src, /fromMinorUnits/, "D-MONEY-001: worksheet totals convert back from minor units");
  assert.doesNotMatch(
    src,
    /landed = buy \+ freight \+ border \+ finance \+ \(buy \* loss\) \/ 100/,
    "D-MONEY-001: do not add worksheet dollars as IEEE floats",
  );
});

test("country report does not auto-fill worksheet from Comtrade or fallback lanes", () => {
  const src = read("app/components/CountryReport.tsx");
  const stack = read("app/components/CostStack.tsx");
  const offers = read("lib/intelligence/cost-offers.ts");
  assert.match(src, /streamCostsKicker/);
  assert.match(src, /costOffersForSelection/);
  assert.match(src, /CostStack/);
  assert.match(src, /Scenario calculator — not a quote/);
  assert.match(stack, /Scenario, not a quote, not TradeSafe profit/);
  assert.match(offers, /that is the gap/);
  assert.match(offers, /Recorded customs average \/ unit value/);
  assert.match(offers, /Not a supplier quote, not a buy price/);
  assert.doesNotMatch(src, /setBuy\([^)]*offer/);
  assert.doesNotMatch(src, /REFERENCE_LANES/);
  assert.doesNotMatch(offers, /allowFallbackGoods/);
  assert.doesNotMatch(offers, /REFERENCE_LANES/);
  assert.doesNotMatch(offers, /assembleCorridor/);
  assert.match(offers, /amountMinor: null/, "sourced offers must not invent a buy dollar");
});

test("empty price pack does not ship seed freight, border, or finance as live dollars", () => {
  const pack = assemblePack([], null);
  assert.ok(pack.lanes.length > 0);
  for (const lane of pack.lanes) {
    assert.equal(lane.buy, 0, `${lane.product} buy must stay missing without Comtrade fallback`);
    assert.equal(lane.sell, 0, `${lane.product} sell must stay missing`);
    assert.equal(lane.freight, 0, `${lane.product} freight must not copy REFERENCE_LANES`);
    assert.equal(lane.border, 0, `${lane.product} border must not copy REFERENCE_LANES`);
    assert.equal(lane.finance, 0, `${lane.product} finance must not copy REFERENCE_LANES`);
    assert.equal(lane.loss, 0, `${lane.product} loss must not copy REFERENCE_LANES`);
    assert.equal(lane.goodsStatus, "missing");
  }
});

test("REFERENCE_LANES seed dollars are zero — cousins of 11200/17600 must not ship", () => {
  for (const lane of REFERENCE_LANES) {
    assert.equal(lane.buy, 0, `${lane.product} buy`);
    assert.equal(lane.sell, 0, `${lane.product} sell`);
    assert.equal(lane.freight, 0, `${lane.product} freight`);
    assert.equal(lane.border, 0, `${lane.product} border`);
    assert.equal(lane.finance, 0, `${lane.product} finance`);
    assert.equal(lane.loss, 0, `${lane.product} loss`);
  }
  const lanes = read("lib/prices/lanes.ts");
  assert.doesNotMatch(lanes, /buy: 14800/);
  assert.doesNotMatch(lanes, /sell: 20500/);
  assert.doesNotMatch(lanes, /buy: 11200/);
  assert.doesNotMatch(lanes, /sell: 17600/);
});

test("empty worksheet does not report $0 landed or implied profit", () => {
  const empty = estimateWorksheetEconomics({
    buy: parseWorksheetField(""),
    sell: parseWorksheetField(""),
    freight: parseWorksheetField(""),
    border: parseWorksheetField(""),
    loss: parseWorksheetField(""),
    finance: parseWorksheetField(""),
  });
  assert.equal(empty.landed, null);
  assert.equal(empty.implied, null);
  assert.equal(empty.decision, "HOLD");
  assert.ok(empty.excluded.includes("buy"));
  assert.ok(empty.excluded.includes("freight"));

  const partial = estimateWorksheetEconomics({
    buy: 10000,
    sell: 15000,
    freight: 800,
    border: null,
    loss: 2,
    finance: 100,
  });
  assert.equal(partial.implied, null);
  assert.equal(partial.decision, "HOLD");
  assert.ok(partial.excluded.includes("border"));

  const complete = estimateWorksheetEconomics({
    buy: 10000,
    sell: 15000,
    freight: 800,
    border: 500,
    loss: 2,
    finance: 100,
  });
  assert.equal(complete.excluded.length, 0);
  assert.equal(complete.landed, 11600);
  assert.equal(complete.implied, 3400);
  assert.equal(complete.decision, "ARITHMETIC");
});
