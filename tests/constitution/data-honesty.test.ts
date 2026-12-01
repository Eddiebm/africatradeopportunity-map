import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { isAllowedTimesfmUrl } from "../../lib/forecast/env.ts";
import { emptyPredictionCopy, predictionDisclaimer, timesfmLabelIsHonest } from "../../lib/forecast/labels.ts";
import { computeInHouseOutlook, outlookIsOfferable } from "../../lib/forecast/in-house.ts";
import { isCompleteBrief } from "../../lib/intelligence/types.ts";
import { CHECKOUT_STATUS, POSITIONING } from "../../lib/reports/sku.ts";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

test("TimesFM enablement rejects arbitrary HTTPS (SSRF / G-005 host allowlist)", () => {
  assert.equal(isAllowedTimesfmUrl("https://evil.example/steal"), false);
  assert.equal(isAllowedTimesfmUrl("http://timesfm.example.test/forecast"), false);
  assert.equal(isAllowedTimesfmUrl(""), false);
  assert.equal(isAllowedTimesfmUrl("https://timesfm.example.workers.dev/forecast"), true);
  assert.equal(isAllowedTimesfmUrl("http://localhost:8788/forecast"), true);
});

test("in-house outlook never claims TimesFM", () => {
  const outlook = computeInHouseOutlook({
    annual: [
      { period: "2023", value: 100 },
      { period: "2024", value: 110 },
    ],
    monthly: [],
    year: 2026,
    annualizedCurrent: 0,
    monthsReported: 0,
    drivers: {
      populationGrowth: { value: 2, period: "2024", url: "https://example.test/pop" },
      gdpGrowth: { value: 3, period: "2024", url: "https://example.test/gdp" },
    },
    now: new Date("2026-11-30T00:00:00.000Z"),
  });
  assert.equal(outlook.usedTimesfm, false);
  assert.equal(timesfmLabelIsHonest(outlook), true);
  assert.doesNotMatch(outlook.method, /times\s*fm/i);
  assert.equal(outlookIsOfferable(outlook), true);
  assert.match(predictionDisclaimer(true), /in-house outlook/i);
  assert.doesNotMatch(predictionDisclaimer(true), /TimesFM is/i);
});

test("unsourced commodity and empty series stay empty — no invented prediction", () => {
  const empty = computeInHouseOutlook({
    annual: [],
    monthly: [],
    year: 2026,
    annualizedCurrent: 0,
    monthsReported: 0,
    drivers: {
      populationGrowth: { value: 2, period: "2024", url: "https://example.test/pop" },
      gdpGrowth: { value: 3, period: "2024", url: "https://example.test/gdp" },
    },
  });
  assert.equal(outlookIsOfferable(empty), false);
  assert.equal(empty.forecastValues.length, 0);
  const copy = emptyPredictionCopy("Ghana", "Rice");
  assert.match(copy.title, /no prediction for Rice in Ghana/);
  const report = readFileSync(join(root, "app/components/CountryReport.tsx"), "utf8");
  const home = readFileSync(join(root, "app/page.tsx"), "utf8");
  const commodities = readFileSync(join(root, "lib/commodities.ts"), "utf8");
  const prediction = readFileSync(join(root, "app/components/OurPrediction.tsx"), "utf8");
  const wrangler = readFileSync(join(root, "wrangler.jsonc"), "utf8");
  assert.match(report, /OurPrediction/);
  assert.match(report, /sourcedCommoditySelected/);
  assert.match(commodities, /export function sourcedCommoditySelected/);
  assert.match(home, /in-house outlook/);
  assert.match(prediction, /if \(!sourced \|\| !hs/);
  assert.doesNotMatch(prediction, /TIMESFM_ENABLED/);
  assert.doesNotMatch(wrangler, /"TIMESFM_ENABLED"\s*:/);
});

test("isCompleteBrief rejects a brief with no sources or measured quantity", () => {
  assert.equal(
    isCompleteBrief({
      id: "fake",
      stance: "buy",
      product: "Ghost onions",
      hsCode: "0703",
      countries: ["Nowhere"],
      months: [1],
      monthLabel: "January",
      headline: "Buy from a buyer we invented",
      why: "Because it sounded plausible",
      watch: "",
      sources: [],
      measured: "",
      status: "quote",
      knowledge: "missing",
    }),
    false,
  );
});

test("order parser does not invent a product or a confidence floor when facts are missing", () => {
  const src = readFileSync(join(root, "lib/opportunities/parse-order.ts"), "utf8");
  assert.doesNotMatch(src, /let confidence = 40/, "P12: confidence must start at 0, not 40");
  assert.doesNotMatch(src, /product \|\| text\.slice/, "P12: missing product must stay empty, not a slice of the paste");
  assert.match(src, /let confidence = 0/);
  assert.match(src, /knowledge: "not-yet-known"/);
  assert.match(src, /knowledgeForValue\(product\)/);
  assert.match(src, /product: product \|\| ""/);
  assert.match(src, /volume: volume \|\| ""/);
});

test("sellable SKU copy forbids escrow and live counterparties", () => {
  assert.match(POSITIONING, /not escrow/i);
  assert.match(POSITIONING, /not a verified buyer/i);
  assert.match(CHECKOUT_STATUS, /not live/i);
  assert.doesNotMatch(CHECKOUT_STATUS, /we hold (your )?funds/i);
});

test("unsourced commodity does not invent a physical market", () => {
  const report = readFileSync(join(root, "app/components/CountryReport.tsx"), "utf8");
  assert.match(report, /We will not invent a market/);
  assert.match(report, /collectPhysicalPlaces/);
  assert.match(report, /cardMatchesCommodity/);
  assert.doesNotMatch(report, /Makola|Agbogbloshie|Kejetia/);
});

test("quotes handler does not load the entire quotes table", () => {
  const src = readFileSync(join(root, "app/api/quotes/route.ts"), "utf8");
  assert.doesNotMatch(src, /db\.select\(\)\.from\(quotes\)\.orderBy/);
});
