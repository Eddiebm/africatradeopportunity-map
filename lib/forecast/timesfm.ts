import { isAllowedTimesfmUrl } from "./env.ts";
import { clamp, directionFromGrowth, isoNow, lastReported, modelVersionFromId, nextPeriod } from "./math.ts";
import {
  DEFAULT_TIMESFM_MODEL_ID,
  DEFAULT_TIMESFM_MODEL_VERSION,
  type DemandOutlook,
  type DemandOutlookInput,
  type ForecastPoint,
  type ForecastRuntimeConfig,
  type SeriesPoint,
  type TimesfmFallbackReason,
} from "./types.ts";

type UnknownRecord = Record<string, unknown>;
type FetchLike = typeof fetch;

export type TimesfmAttempt =
  | { ok: true; outlook: DemandOutlook }
  | { ok: false; reason: TimesfmFallbackReason };

function asRecord(value: unknown): UnknownRecord | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as UnknownRecord) : null;
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function numberArray(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const numbers: number[] = [];
  for (const item of value) {
    const n = asFiniteNumber(item);
    if (n === null) return null;
    numbers.push(n);
  }
  return numbers;
}

function quantileTriple(step: unknown): { q10?: number; q50?: number; q90?: number; mean?: number } {
  if (Array.isArray(step)) {
    const nums = step.map(asFiniteNumber);
    if (nums.every((n) => n !== null) && nums.length >= 10) {
      return {
        mean: nums[0] as number,
        q10: nums[1] as number,
        q50: nums[5] as number,
        q90: nums[9] as number,
      };
    }
    if (nums.every((n) => n !== null) && nums.length >= 3) {
      return { q10: nums[0] as number, q50: nums[1] as number, q90: nums[2] as number };
    }
  }
  const rec = asRecord(step);
  if (!rec) return {};
  return {
    mean: asFiniteNumber(rec.mean) ?? undefined,
    q10: asFiniteNumber(rec.q10) ?? undefined,
    q50: asFiniteNumber(rec.q50) ?? asFiniteNumber(rec.value) ?? undefined,
    q90: asFiniteNumber(rec.q90) ?? undefined,
  };
}

function extractPointForecast(body: unknown): number[] | null {
  const rec = asRecord(body);
  if (!rec) return null;

  const direct = numberArray(rec.point_forecast);
  if (direct) return direct;

  if (Array.isArray(rec.forecast) && rec.forecast.length > 0) {
    if (typeof rec.forecast[0] === "number" || typeof rec.forecast[0] === "string") {
      return numberArray(rec.forecast);
    }
    const values: number[] = [];
    for (const item of rec.forecast) {
      const row = asRecord(item);
      const n = asFiniteNumber(row?.value ?? row?.q50 ?? row?.mean);
      if (n === null) return null;
      values.push(n);
    }
    return values;
  }

  if (Array.isArray(rec.predictions) && rec.predictions[0]) {
    const first = asRecord(rec.predictions[0]);
    const nested = numberArray(first?.point_forecast);
    if (nested) return nested;
    const nestedValue = asFiniteNumber(first?.value);
    if (nestedValue !== null) return [nestedValue];
  }

  const outputs = asRecord(rec.outputs);
  const meanPred = numberArray(outputs?.mean_predictions ?? rec.mean_predictions);
  if (meanPred) return meanPred;

  return null;
}

function extractQuantiles(body: unknown): unknown[] | null {
  const rec = asRecord(body);
  if (!rec) return null;
  if (Array.isArray(rec.quantile_forecast) && rec.quantile_forecast.length) return rec.quantile_forecast;
  if (Array.isArray(rec.forecast) && asRecord(rec.forecast[0])?.q10 !== undefined) return rec.forecast;
  const firstPred = Array.isArray(rec.predictions) ? asRecord(rec.predictions[0]) : null;
  if (Array.isArray(firstPred?.quantile_forecast)) return firstPred.quantile_forecast;
  return null;
}

function extractModelId(body: unknown, fallback: string): string {
  const rec = asRecord(body);
  const fromBody = String(rec?.model_id || rec?.model || rec?.modelId || "").trim();
  return fromBody || fallback;
}

function looksLikeTimesfmModel(modelId: string): boolean {
  return /timesfm/i.test(modelId);
}

function confidenceFromQuantiles(points: ForecastPoint[], fallback: number): number {
  const withBands = points.find((point) => point.q10 !== undefined && point.q90 !== undefined);
  if (!withBands || withBands.q10 === undefined || withBands.q90 === undefined) return fallback;
  const mid = withBands.q50 ?? withBands.value;
  const spread = (withBands.q90 - withBands.q10) / Math.max(Math.abs(mid), 1);
  return Math.round(clamp(30 + clamp(1 - spread, 0, 1) * 62, 25, 92));
}

function annualSeriesForRequest(annual: SeriesPoint[]): SeriesPoint[] {
  return annual.map((point) => ({
    period: point.period,
    value: typeof point.value === "number" && Number.isFinite(point.value) ? point.value : null,
  }));
}

export function buildTimesfmRequest(input: DemandOutlookInput, config: ForecastRuntimeConfig) {
  const series = annualSeriesForRequest(input.annual);
  const values = series.map((point) => point.value);
  return {
    model: config.modelId,
    freq: "Y" as const,
    horizon: 1,
    series,
    inputs: values,
    parameters: { horizon: 1, freq: "Y" as const },
    monthly_series: input.monthly,
  };
}

export function parseTimesfmResponse(
  body: unknown,
  input: DemandOutlookInput,
  config: ForecastRuntimeConfig,
): TimesfmAttempt {
  const rec = asRecord(body);
  if (!rec) return { ok: false, reason: "invalid-response" };
  if (rec.ok === false) return { ok: false, reason: "invalid-response" };

  const points = extractPointForecast(body);
  if (!points || points.length === 0) return { ok: false, reason: "empty-forecast" };

  const modelId = extractModelId(body, config.modelId || DEFAULT_TIMESFM_MODEL_ID);
  if (!looksLikeTimesfmModel(modelId) && !looksLikeTimesfmModel(config.modelId)) {
    return { ok: false, reason: "invalid-response" };
  }

  const last = lastReported(input.annual);
  const startPeriod = last?.period || String(input.year);
  const quantiles = extractQuantiles(body);
  const forecastValues: ForecastPoint[] = points.map((value, index) => {
    const q = quantiles?.[index] ? quantileTriple(quantiles[index]) : quantileTriple(undefined);
    let period = startPeriod;
    for (let i = 0; i <= index; i += 1) period = nextPeriod(period, "Y");
    const row = Array.isArray(rec.forecast) ? asRecord(rec.forecast[index]) : null;
    return {
      period: String(row?.period || period),
      value,
      mean: q.mean,
      q10: q.q10,
      q50: q.q50 ?? value,
      q90: q.q90,
    };
  });

  const annualValue = points.length === 12 ? points.reduce((sum, n) => sum + n, 0) : points[0];
  if (!Number.isFinite(annualValue)) return { ok: false, reason: "empty-forecast" };

  const recentBase = input.annualizedCurrent || (last?.value as number | undefined) || 0;
  const growthRate = recentBase ? annualValue / recentBase - 1 : 0;
  const bodyConfidence = asFiniteNumber(rec.confidence);
  const seriesFloor = Math.round(clamp(35 + input.annual.filter((p) => (p.value || 0) > 0).length * 7, 25, 80));
  const confidence =
    bodyConfidence === null
      ? confidenceFromQuantiles(forecastValues, seriesFloor)
      : Math.round(clamp(bodyConfidence > 1 ? bodyConfidence : bodyConfidence * 100, 25, 92));

  const modelVersion =
    String(rec.model_version || rec.modelVersion || "").trim() ||
    modelVersionFromId(modelId) ||
    DEFAULT_TIMESFM_MODEL_VERSION;
  const sourceDate = String(rec.source_date || rec.sourceDate || "").trim() || isoNow(input.now);
  const horizon = asFiniteNumber(rec.horizon) || points.length || 1;

  return {
    ok: true,
    outlook: {
      nextYear: input.year + 1,
      value: annualValue,
      direction: directionFromGrowth(growthRate),
      growthRate,
      confidence,
      method: `TradeSafe Predictions from reported Comtrade values. Horizon ${horizon}. This is a statistical projection, not a purchase order.`,
      evidenceCategory: "timesfm",
      provider: "timesfm",
      modelId,
      modelVersion,
      horizon,
      sourceDate,
      usedTimesfm: true,
      forecastValues,
      drivers: input.drivers,
    },
  };
}

export function reserveTimesfmCall(config: ForecastRuntimeConfig): {
  reserved: boolean;
  reason: TimesfmFallbackReason;
} {
  if (!config.enabled || !config.apiUrl) {
    return { reserved: false, reason: "not-configured" };
  }
  if (!isAllowedTimesfmUrl(config.apiUrl)) {
    return { reserved: false, reason: "invalid-url" };
  }
  if (!(config.spendCeilingUsd > 0)) {
    return { reserved: false, reason: "not-configured" };
  }
  return { reserved: true, reason: "not-configured" };
}

export async function requestTimesfmForecast(
  input: DemandOutlookInput,
  config: ForecastRuntimeConfig,
  fetchImpl: FetchLike = fetch,
): Promise<TimesfmAttempt> {
  const reservation = reserveTimesfmCall(config);
  if (!reservation.reserved) return { ok: false, reason: reservation.reason };

  const headers: Record<string, string> = { accept: "application/json", "content-type": "application/json" };
  if (config.apiToken) headers.authorization = `Bearer ${config.apiToken}`;

  try {
    const response = await fetchImpl(config.apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(buildTimesfmRequest(input, config)),
      signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (!response.ok) return { ok: false, reason: "http-error" };
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return { ok: false, reason: "invalid-response" };
    }
    return parseTimesfmResponse(body, input, config);
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "TimeoutError" || name === "AbortError") return { ok: false, reason: "timeout" };
    return { ok: false, reason: "network-error" };
  }
}
