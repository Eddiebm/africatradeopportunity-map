import assert from "node:assert/strict";
import test from "node:test";
import { forecastConfigFromEnv, selectForecastProvider } from "../lib/forecast/env.ts";
import { computeInHouseOutlook, outlookIsOfferable, seriesHasDemandHistory } from "../lib/forecast/in-house.ts";
import { emptyPredictionCopy, forecastModelLabel, forecastSourceForOutlook, outlookClaimsTimesfm, predictionDisclaimer, publicForecastMethod, timesfmLabelIsHonest, TRADESAFE_PREDICTIONS_LABEL } from "../lib/forecast/labels.ts";
import { resolveDemandOutlook } from "../lib/forecast/provider.ts";
import type { DemandOutlook, DemandOutlookInput } from "../lib/forecast/types.ts";

const sampleInput: DemandOutlookInput = {
  annual: [
    { period: "2020", value: 100 },
    { period: "2021", value: 110 },
    { period: "2022", value: 121 },
    { period: "2023", value: 130 },
    { period: "2024", value: 140 },
  ],
  monthly: [],
  year: 2026,
  annualizedCurrent: 0,
  monthsReported: 0,
  drivers: {
    populationGrowth: { value: 2.1, period: "2024", url: "https://example.test/pop" },
    gdpGrowth: { value: 3.4, period: "2024", url: "https://example.test/gdp" },
  },
  now: new Date("2026-11-30T12:00:00.000Z"),
};

const timesfmUrl = "https://timesfm-test.example.workers.dev/forecast";
const timesfmEnabled = {
  TIMESFM_API_URL: timesfmUrl,
  TIMESFM_ENABLED: "1",
  TIMESFM_SPEND_CEILING_USD: 1,
} as const;

function jsonFetch(body: unknown, status = 200): typeof fetch {
  return async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
}

function assertNoTimesfmClaim(outlook: DemandOutlook, note: string) {
  assert.equal(outlook.usedTimesfm, false, note);
  assert.equal(outlook.evidenceCategory, "in-house", note);
  assert.equal(outlook.provider, "in-house", note);
  assert.equal(outlookClaimsTimesfm(outlook), false, `${note}: claims helper`);
  const label = forecastModelLabel(outlook);
  assert.equal(label.inHouse, true, note);
  assert.equal(label.kicker, TRADESAFE_PREDICTIONS_LABEL);
  assert.equal(label.name, TRADESAFE_PREDICTIONS_LABEL);
  assert.doesNotMatch(label.kicker, /times\s*fm/i);
  assert.doesNotMatch(label.name, /times\s*fm/i);
  assert.doesNotMatch(outlook.method, /times\s*fm/i);
  assert.doesNotMatch(publicForecastMethod(outlook.method), /times\s*fm/i);
  assert.doesNotMatch(outlook.modelId, /timesfm/i);
  assert.equal(forecastSourceForOutlook(outlook), null);
}

test("unset env uses in-house and never claims TimesFM", async () => {
  const config = forecastConfigFromEnv({});
  assert.equal(selectForecastProvider(config), "in-house");
  const outlook = await resolveDemandOutlook(sampleInput, config, jsonFetch({ point_forecast: [999] }));
  assertNoTimesfmClaim(outlook, "unset env");
  assert.equal(outlook.fallbackReason, "not-configured");
  assert.equal(timesfmLabelIsHonest(outlook), true);
});

test("HF token without TIMESFM_API_URL stays on in-house", async () => {
  const config = forecastConfigFromEnv({ TIMESFM_HF_TOKEN: "hf_test_token" });
  assert.equal(config.enabled, false);
  assert.equal(selectForecastProvider(config), "in-house");
  const outlook = await resolveDemandOutlook(sampleInput, config);
  assertNoTimesfmClaim(outlook, "token only");
});

test("non-HTTPS remote URL is not an enable switch", () => {
  const config = forecastConfigFromEnv({ TIMESFM_API_URL: "http://timesfm.example.test/forecast" });
  assert.equal(config.enabled, false);
  assert.equal(selectForecastProvider(config), "in-house");
});

test("allowlisted URL without TIMESFM_ENABLED stays off", () => {
  const config = forecastConfigFromEnv({ TIMESFM_API_URL: timesfmUrl });
  assert.equal(config.enabled, false);
  assert.equal(selectForecastProvider(config), "in-house");
});

test("TimesFM POST does not fire without a spend reservation", async () => {
  let called = false;
  const fetchImpl: typeof fetch = async () => {
    called = true;
    return new Response("{}", { status: 200 });
  };
  const config = forecastConfigFromEnv({ TIMESFM_API_URL: timesfmUrl, TIMESFM_ENABLED: "1" });
  const outlook = await resolveDemandOutlook(sampleInput, config, fetchImpl);
  assert.equal(called, false);
  assert.equal(outlook.fallbackReason, "not-configured");
});

test("in-house formula stays deterministic CAGR/momentum/World Bank", () => {
  const outlook = computeInHouseOutlook(sampleInput);
  assert.ok(outlook.value > 150 && outlook.value < 157);
  assert.equal(outlook.direction, "rising");
  assert.equal(outlook.confidence, 70);
  assert.match(outlook.method, /TradeSafe Predictions/);
  assertNoTimesfmClaim(outlook, "direct in-house");
  assert.equal(outlookIsOfferable(outlook), true);
  assert.equal(seriesHasDemandHistory(sampleInput.annual, sampleInput.monthly), true);
});

test("empty series is not an offerable prediction", () => {
  const emptyInput: DemandOutlookInput = {
    ...sampleInput,
    annual: [
      { period: "2023", value: 0 },
      { period: "2024", value: null },
    ],
    monthly: [],
    annualizedCurrent: 0,
    monthsReported: 0,
  };
  const outlook = computeInHouseOutlook(emptyInput);
  assert.equal(seriesHasDemandHistory(emptyInput.annual, emptyInput.monthly), false);
  assert.equal(outlook.value, 0);
  assert.equal(outlook.forecastValues.length, 0);
  assert.equal(outlook.usedTimesfm, false);
  assert.equal(outlookIsOfferable(outlook), false);
  const copy = emptyPredictionCopy("Ghana", "Rice");
  assert.match(copy.title, /no prediction for Rice in Ghana/);
  assert.match(copy.body, /will not invent a chart/i);
  assert.match(predictionDisclaimer(true), /in-house outlook/i);
  assert.match(predictionDisclaimer(true), /not TimesFM/i);
});

test("TimesFM POST sends Comtrade series and bearer token", async () => {
  let captured: Request | null = null;
  const fetchImpl: typeof fetch = async (input, init) => {
    captured = new Request(input, init);
    return new Response(
      JSON.stringify({
        model_id: "google/timesfm-2.5-200m-pytorch",
        point_forecast: [150],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };
  const config = forecastConfigFromEnv({
    ...timesfmEnabled,
    TIMESFM_HF_TOKEN: "hf_test_token",
  });
  await resolveDemandOutlook(sampleInput, config, fetchImpl);
  assert.ok(captured);
  assert.equal(captured.method, "POST");
  assert.equal(captured.headers.get("authorization"), "Bearer hf_test_token");
  const body = (await captured.json()) as {
    freq: string;
    horizon: number;
    series: Array<{ value: number | null }>;
    inputs: Array<number | null>;
  };
  assert.equal(body.freq, "Y");
  assert.equal(body.horizon, 1);
  assert.deepEqual(
    body.series.map((row) => row.value),
    [100, 110, 121, 130, 140],
  );
  assert.deepEqual(body.inputs, [100, 110, 121, 130, 140]);
});

test("successful TimesFM response stays TradeSafe-branded with internal model id", async () => {
  const config = forecastConfigFromEnv({
    ...timesfmEnabled,
    TIMESFM_HF_TOKEN: "hf_test_token",
    TIMESFM_MODEL_ID: "google/timesfm-2.5-200m-pytorch",
  });
  assert.equal(selectForecastProvider(config), "timesfm");
  const outlook = await resolveDemandOutlook(
    sampleInput,
    config,
    jsonFetch({
      ok: true,
      model_id: "google/timesfm-2.5-200m-pytorch",
      model_version: "2.5",
      source_date: "2026-11-30T00:00:00.000Z",
      horizon: 1,
      point_forecast: [168],
      quantile_forecast: [[170, 140, 150, 160, 165, 168, 172, 180, 190, 210]],
    }),
  );
  assert.equal(outlook.usedTimesfm, true);
  assert.equal(outlook.evidenceCategory, "timesfm");
  assert.equal(outlook.provider, "timesfm");
  assert.equal(outlook.value, 168);
  assert.ok(Math.abs(outlook.growthRate - (168 / 140 - 1)) < 1e-9);
  assert.equal(outlook.modelId, "google/timesfm-2.5-200m-pytorch");
  assert.equal(outlook.modelVersion, "2.5");
  assert.equal(outlook.horizon, 1);
  assert.equal(outlook.sourceDate, "2026-11-30T00:00:00.000Z");
  assert.ok(outlook.forecastValues.length >= 1);
  assert.equal(timesfmLabelIsHonest(outlook), true);
  const label = forecastModelLabel(outlook);
  assert.equal(label.inHouse, false);
  assert.equal(label.kicker, TRADESAFE_PREDICTIONS_LABEL);
  assert.equal(label.name, TRADESAFE_PREDICTIONS_LABEL);
  assert.doesNotMatch(label.kicker, /times\s*fm/i);
  assert.doesNotMatch(label.name, /times\s*fm/i);
  assert.match(outlook.method, /TradeSafe Predictions/);
  assert.doesNotMatch(outlook.method, /times\s*fm/i);
  assert.doesNotMatch(publicForecastMethod(outlook.method), /times\s*fm/i);
  assert.equal(forecastSourceForOutlook(outlook), null);
});

test("HTTP failure falls back to in-house without a TimesFM label", async () => {
  const config = forecastConfigFromEnv(timesfmEnabled);
  const outlook = await resolveDemandOutlook(sampleInput, config, jsonFetch({ error: "down" }, 503));
  assertNoTimesfmClaim(outlook, "http 503");
  assert.equal(outlook.fallbackReason, "http-error");
});

test("CAGR-shaped payload labeled TimesFM without forecast values is rejected", async () => {
  const config = forecastConfigFromEnv(timesfmEnabled);
  const fakeCagr = computeInHouseOutlook(sampleInput).value;
  const outlook = await resolveDemandOutlook(
    sampleInput,
    config,
    jsonFetch({
      method: "TimesFM",
      evidenceCategory: "timesfm",
      usedTimesfm: true,
      value: fakeCagr,
    }),
  );
  assertNoTimesfmClaim(outlook, "fake labeled CAGR");
  assert.equal(outlook.fallbackReason, "empty-forecast");
  assert.notEqual(outlook.evidenceCategory, "timesfm");
});

test("invalid JSON falls back without a TimesFM label", async () => {
  const config = forecastConfigFromEnv(timesfmEnabled);
  const outlook = await resolveDemandOutlook(sampleInput, config, async () => new Response("not-json", { status: 200 }));
  assertNoTimesfmClaim(outlook, "invalid json");
  assert.equal(outlook.fallbackReason, "invalid-response");
});

test("network error falls back without a TimesFM label", async () => {
  const config = forecastConfigFromEnv(timesfmEnabled);
  const outlook = await resolveDemandOutlook(sampleInput, config, async () => {
    throw new Error("socket hang up");
  });
  assertNoTimesfmClaim(outlook, "network error");
  assert.equal(outlook.fallbackReason, "network-error");
});

test("TimesFM label cannot be honest without a successful model response", () => {
  const forged: DemandOutlook = {
    ...computeInHouseOutlook(sampleInput),
    evidenceCategory: "timesfm",
    provider: "timesfm",
    usedTimesfm: true,
    method: "TimesFM",
    modelId: "google/timesfm-2.5-200m-pytorch",
    forecastValues: [],
  };
  assert.equal(timesfmLabelIsHonest(forged), false);
});

test("public copy never names TimesFM even when the engine method does", () => {
  const copy = publicForecastMethod("TimesFM 2.5 (google/timesfm-2.5-200m-pytorch) over HTTPS.");
  assert.match(copy, /TradeSafe Predictions/);
  assert.doesNotMatch(copy, /times\s*fm/i);
  assert.doesNotMatch(copy, /google/i);
});
