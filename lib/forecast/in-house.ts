import { clamp, directionFromGrowth, isoNow } from "./math.ts";
import {
  IN_HOUSE_METHOD,
  IN_HOUSE_MODEL_ID,
  IN_HOUSE_MODEL_VERSION,
  type DemandOutlook,
  type DemandOutlookInput,
  type SeriesPoint,
  type TimesfmFallbackReason,
} from "./types.ts";

export function seriesHasDemandHistory(annual: SeriesPoint[], monthly: SeriesPoint[] = []): boolean {
  return [...annual, ...monthly].some(
    (point) => typeof point.value === "number" && Number.isFinite(point.value) && point.value > 0,
  );
}

export function outlookIsOfferable(
  outlook: Pick<DemandOutlook, "value" | "forecastValues">,
): boolean {
  return outlook.forecastValues.length > 0 && Number.isFinite(outlook.value) && outlook.value > 0;
}

export function computeInHouseOutlook(
  input: DemandOutlookInput,
  fallbackReason?: TimesfmFallbackReason,
): DemandOutlook {
  const active = input.annual.filter((point) => typeof point.value === "number" && point.value > 0);
  const first = active[0];
  const last = active.at(-1);
  const spans = first && last ? Math.max(1, Number(last.period) - Number(first.period)) : 1;
  const cagr = first && last && first.value && first.value > 0 ? Math.pow((last.value as number) / first.value, 1 / spans) - 1 : 0;
  const lastValue = (last?.value as number | undefined) || 0;
  const recentBase = input.annualizedCurrent || lastValue || 0;
  const momentum = input.annualizedCurrent && lastValue ? input.annualizedCurrent / lastValue - 1 : cagr;
  const demandTailwind = clamp(
    (input.drivers.populationGrowth.value * 0.4 + input.drivers.gdpGrowth.value * 0.25) / 100,
    -0.04,
    0.08,
  );
  const forecastRate = clamp(cagr * 0.6 + momentum * 0.3 + demandTailwind, -0.3, 0.5);
  const forecast = recentBase ? recentBase * (1 + forecastRate) : 0;
  const observations = active.length + Math.min(3, input.monthsReported / 3);
  const confidence = Math.round(clamp(35 + observations * 7 + (input.monthsReported >= 3 ? 10 : 0), 25, 92));
  const nextYear = input.year + 1;
  return {
    nextYear,
    value: forecast,
    direction: directionFromGrowth(forecastRate),
    growthRate: forecastRate,
    confidence,
    method: IN_HOUSE_METHOD,
    evidenceCategory: "in-house",
    provider: "in-house",
    modelId: IN_HOUSE_MODEL_ID,
    modelVersion: IN_HOUSE_MODEL_VERSION,
    horizon: 1,
    sourceDate: isoNow(input.now),
    usedTimesfm: false,
    fallbackReason,
    forecastValues: forecast ? [{ period: String(nextYear), value: forecast }] : [],
    drivers: input.drivers,
  };
}
