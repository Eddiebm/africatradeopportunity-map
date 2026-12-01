export type ForecastEvidenceCategory = "in-house" | "timesfm";
export type ForecastProviderId = "in-house" | "timesfm";
export type OutlookDirection = "rising" | "falling" | "stable";
export type SeriesFrequency = "Y" | "M";

export type TimesfmFallbackReason =
  | "not-configured"
  | "invalid-url"
  | "timeout"
  | "http-error"
  | "invalid-response"
  | "empty-forecast"
  | "network-error";

export type SeriesPoint = {
  period: string;
  value: number | null;
};

export type WorldBankDriver = {
  value: number;
  period: string;
  url: string;
};

export type InHouseDrivers = {
  populationGrowth: WorldBankDriver;
  gdpGrowth: WorldBankDriver;
};

export type ForecastPoint = {
  period: string;
  value: number;
  mean?: number;
  q10?: number;
  q50?: number;
  q90?: number;
};

export type ForecastEnvLike = {
  TIMESFM_API_URL?: string | null;
  TIMESFM_API_TOKEN?: string | null;
  TIMESFM_HF_TOKEN?: string | null;
  TIMESFM_MODEL_ID?: string | null;
  TIMESFM_TIMEOUT_MS?: string | number | null;
  TIMESFM_ENABLED?: string | null;
  TIMESFM_SPEND_CEILING_USD?: string | number | null;
};

export type ForecastRuntimeConfig = {
  /** True only when TIMESFM_ENABLED=1 and TIMESFM_API_URL is host-allowlisted. */
  enabled: boolean;
  apiUrl: string;
  apiToken: string;
  modelId: string;
  timeoutMs: number;
  spendCeilingUsd: number;
};

export type DemandOutlookInput = {
  annual: SeriesPoint[];
  monthly: SeriesPoint[];
  year: number;
  annualizedCurrent: number;
  monthsReported: number;
  drivers: InHouseDrivers;
  now?: Date;
};

export type DemandOutlook = {
  nextYear: number;
  value: number;
  direction: OutlookDirection;
  growthRate: number;
  confidence: number;
  method: string;
  evidenceCategory: ForecastEvidenceCategory;
  provider: ForecastProviderId;
  modelId: string;
  modelVersion: string;
  horizon: number;
  sourceDate: string;
  usedTimesfm: boolean;
  fallbackReason?: TimesfmFallbackReason;
  forecastValues: ForecastPoint[];
  drivers: InHouseDrivers;
};

export const IN_HOUSE_MODEL_ID = "tradesafe-africa-in-house";
export const IN_HOUSE_MODEL_VERSION = "cagr-momentum-wb-1";
export const IN_HOUSE_METHOD =
  "TradeSafe Predictions from reported Comtrade history, recent monthly pace, and official development indicators. This is a statistical projection, not a purchase order.";

export const DEFAULT_TIMESFM_MODEL_ID = "google/timesfm-2.5-200m-pytorch";
export const DEFAULT_TIMESFM_MODEL_VERSION = "2.5";
export const DEFAULT_TIMESFM_TIMEOUT_MS = 8000;
export const TIMESFM_MODEL_CARD_URL = "https://huggingface.co/google/timesfm-2.5-200m-pytorch";
