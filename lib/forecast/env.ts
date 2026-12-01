import {
  DEFAULT_TIMESFM_MODEL_ID,
  DEFAULT_TIMESFM_TIMEOUT_MS,
  type ForecastEnvLike,
  type ForecastRuntimeConfig,
} from "./types.ts";

/**
 * TimesFM is a separate Cloudflare app. TradeSafe does not load weights here.
 * The path stays off until TIMESFM_ENABLED=1, the URL host is allowlisted, and
 * a spend ceiling is reserved. Any other https host is SSRF, not configuration.
 *
 * - TIMESFM_API_URL — allowlisted workers.dev or localhost only.
 * - TIMESFM_ENABLED — must be "1". A URL alone does not enable TimesFM.
 * - TIMESFM_SPEND_CEILING_USD — must be > 0 before POST. Default 0 (no spend).
 * - TIMESFM_API_TOKEN — optional bearer for that URL.
 * - TIMESFM_HF_TOKEN — optional bearer when TIMESFM_API_TOKEN is unset.
 * - TIMESFM_MODEL_ID — optional, default google/timesfm-2.5-200m-pytorch
 * - TIMESFM_TIMEOUT_MS — optional, default 8000
 */
export function forecastConfigFromEnv(env: ForecastEnvLike = {}): ForecastRuntimeConfig {
  const apiUrl = String(env.TIMESFM_API_URL || "").trim();
  const apiToken = String(env.TIMESFM_API_TOKEN || env.TIMESFM_HF_TOKEN || "").trim();
  const modelId = String(env.TIMESFM_MODEL_ID || "").trim() || DEFAULT_TIMESFM_MODEL_ID;
  const timeoutRaw = Number(env.TIMESFM_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : DEFAULT_TIMESFM_TIMEOUT_MS;
  const spendRaw = Number(env.TIMESFM_SPEND_CEILING_USD);
  const spendCeilingUsd = Number.isFinite(spendRaw) && spendRaw > 0 ? spendRaw : 0;
  const enabledFlag = String(env.TIMESFM_ENABLED || "").trim() === "1";
  return {
    enabled: enabledFlag && isAllowedTimesfmUrl(apiUrl),
    apiUrl,
    apiToken,
    modelId,
    timeoutMs,
    spendCeilingUsd,
  };
}

export function isAllowedTimesfmUrl(value: string): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const local = host === "localhost" || host === "127.0.0.1";
    const https = url.protocol === "https:";
    const http = url.protocol === "http:";
    if (local && (http || https)) return true;
    const workersDev = host === "workers.dev" || host.endsWith(".workers.dev");
    if (workersDev && https) return true;
    return false;
  } catch {
    return false;
  }
}

export function selectForecastProvider(config: ForecastRuntimeConfig): "in-house" | "timesfm" {
  return config.enabled ? "timesfm" : "in-house";
}
