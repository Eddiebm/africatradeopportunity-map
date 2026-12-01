import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { isAllowedTimesfmUrl } from "../../lib/forecast/env.ts";
import { timesfmLabelIsHonest } from "../../lib/forecast/labels.ts";
import { computeInHouseOutlook } from "../../lib/forecast/in-house.ts";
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

test("quotes handler does not load the entire quotes table", () => {
  const src = readFileSync(join(root, "app/api/quotes/route.ts"), "utf8");
  assert.doesNotMatch(src, /db\.select\(\)\.from\(quotes\)\.orderBy/);
});
