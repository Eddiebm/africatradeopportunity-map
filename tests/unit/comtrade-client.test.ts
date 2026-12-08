import assert from "node:assert/strict";
import test from "node:test";
import { assertPreviewUrl, previewAnnualUrl } from "../../lib/comtrade/client.ts";
import { loadImportIntelligence } from "../../lib/comtrade/intel.ts";
import { GHANA_TOMATO_COMTRADE_SNAPSHOT } from "../../lib/comtrade/snapshot.ts";
import { isAllowedFetchUrl } from "../../lib/http/allowlist.ts";

const offForecast = {
  enabled: false,
  apiUrl: "",
  apiToken: "",
  modelId: "in-house",
  timeoutMs: 8000,
  spendCeilingUsd: 0,
};

test("Comtrade preview URL is one year, allowlisted, no aggregateBy or partner=all", () => {
  const url = previewAnnualUrl("2023", "288", "0702");
  assert.match(url, /^https:\/\/comtradeapi\.un\.org\/public\/v1\/preview/);
  assert.match(url, /period=2023/);
  assert.doesNotMatch(url, /aggregateBy/);
  assert.doesNotMatch(url, /partnerCode=all/);
  assert.equal(isAllowedFetchUrl(url), true);
  assert.equal(isAllowedFetchUrl("https://evil.example/steal"), false);
  assert.throws(() => previewAnnualUrl("2020,2021", "288", "0702"));
  assert.throws(() =>
    assertPreviewUrl("https://comtradeapi.un.org/public/v1/preview/C/A/HS?period=2023&aggregateBy=6&reporterCode=288&partnerCode=0&flowCode=M&cmdCode=0702"),
  );
});

test("Ghana tomato last-good snapshot is dated official preview, not invented", () => {
  assert.equal(GHANA_TOMATO_COMTRADE_SNAPSHOT.asOf, "2026-12-02");
  assert.equal(GHANA_TOMATO_COMTRADE_SNAPSHOT.sourceHost, "comtradeapi.un.org");
  const row = GHANA_TOMATO_COMTRADE_SNAPSHOT.annual.find((item) => item.period === "2023");
  assert.ok(row);
  assert.equal(row?.primaryValue, 171026.163);
  assert.equal(
    GHANA_TOMATO_COMTRADE_SNAPSHOT.annual.find((item) => item.period === "2020"),
    undefined,
  );
});

test("live Ghana 0702 assemble uses fetched rows; rice with total failure fails closed", async () => {
  const live = await loadImportIntelligence({
    country: "Ghana",
    hs: "0702",
    forecast: offForecast,
    now: new Date("2026-12-02T00:00:00.000Z"),
    fetchImpl: async (input) => {
      const url = String(input);
      if (url.includes("api.worldbank.org")) {
        return new Response(JSON.stringify([{ page: 1 }, []]), { status: 200 });
      }
      if (url.includes("period=2023")) {
        return new Response(
          JSON.stringify({
            data: [{ period: "2023", primaryValue: 171026.163, netWgt: 3254556.05, cmdDesc: "Tomatoes; fresh or chilled", isReported: false }],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    },
  });
  assert.equal(live.ok, true);
  if (live.ok) {
    assert.equal(live.body.recordStatus, "live");
    const y2023 = live.body.annual.find((row) => row.period === "2023");
    assert.equal(y2023?.value, 171026.163);
    assert.equal(live.body.supply.africanSuppliers.length, 0);
    assert.match(live.body.supply.status, /preview-has-no-partner-breakdown/);
  }

  const riceFail = await loadImportIntelligence({
    country: "Ghana",
    hs: "1006",
    forecast: offForecast,
    now: new Date("2026-12-02T00:00:00.000Z"),
    fetchImpl: async () => new Response(JSON.stringify({ message: "Rate limit is exceeded." }), { status: 429 }),
  });
  assert.equal(riceFail.ok, false);
  if (!riceFail.ok) {
    assert.equal(riceFail.status, 503);
    assert.match(riceFail.error, /will not invent a chart/i);
  }

  const tomatoLastGood = await loadImportIntelligence({
    country: "Ghana",
    hs: "0702",
    forecast: offForecast,
    now: new Date("2026-12-02T00:00:00.000Z"),
    fetchImpl: async () => new Response(JSON.stringify({ message: "Rate limit is exceeded." }), { status: 429 }),
  });
  assert.equal(tomatoLastGood.ok, true);
  if (tomatoLastGood.ok) {
    assert.equal(tomatoLastGood.body.recordStatus, "last-good");
    assert.equal(tomatoLastGood.body.asOf, "2026-12-02");
    const y2023 = tomatoLastGood.body.annual.find((row) => row.period === "2023");
    assert.equal(y2023?.value, 171026.163);
  }
});
