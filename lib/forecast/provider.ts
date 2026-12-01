import { forecastConfigFromEnv, selectForecastProvider } from "./env.ts";
import { computeInHouseOutlook } from "./in-house.ts";
import { timesfmLabelIsHonest } from "./labels.ts";
import { requestTimesfmForecast } from "./timesfm.ts";
import type { DemandOutlook, DemandOutlookInput, ForecastEnvLike, ForecastRuntimeConfig } from "./types.ts";

type FetchLike = typeof fetch;

export { forecastConfigFromEnv, selectForecastProvider } from "./env.ts";
export { computeInHouseOutlook, outlookIsOfferable, seriesHasDemandHistory } from "./in-house.ts";
export {
  emptyPredictionCopy,
  forecastModelLabel,
  forecastSourceForOutlook,
  OUR_PREDICTION_HEADING,
  outlookClaimsTimesfm,
  predictionDirectionLabel,
  predictionDisclaimer,
  publicForecastMethod,
  timesfmLabelIsHonest,
  TRADESAFE_PREDICTIONS_LABEL,
} from "./labels.ts";

export async function resolveDemandOutlook(
  input: DemandOutlookInput,
  config: ForecastRuntimeConfig,
  fetchImpl: FetchLike = fetch,
): Promise<DemandOutlook> {
  const attempted = selectForecastProvider(config);
  if (attempted !== "timesfm") {
    return computeInHouseOutlook(input, "not-configured");
  }

  const timesfm = await requestTimesfmForecast(input, config, fetchImpl);
  if (timesfm.ok) {
    if (!timesfmLabelIsHonest(timesfm.outlook)) return computeInHouseOutlook(input, "invalid-response");
    return timesfm.outlook;
  }
  return computeInHouseOutlook(input, timesfm.reason);
}

export async function resolveDemandOutlookFromEnv(
  input: DemandOutlookInput,
  env: ForecastEnvLike,
  fetchImpl: FetchLike = fetch,
): Promise<DemandOutlook> {
  return resolveDemandOutlook(input, forecastConfigFromEnv(env), fetchImpl);
}
