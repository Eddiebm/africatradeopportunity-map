import { type DemandOutlook, type ForecastEvidenceCategory, type OutlookDirection } from "./types.ts";

/** User-facing product name. Engine identity stays in evidenceCategory / modelId. */
export const TRADESAFE_PREDICTIONS_LABEL = "TradeSafe Predictions";
export const OUR_PREDICTION_HEADING = "Our prediction";

export function emptyPredictionCopy(country: string, display: string): { title: string; body: string } {
  const name = display.trim() || "this commodity";
  const place = country.trim() || "this country";
  return {
    title: `We have no prediction for ${name} in ${place}`,
    body: "No reported series. We will not invent a chart. In-house outlook only — not TimesFM, not a live price, and not a guaranteed profit.",
  };
}

export function predictionDisclaimer(inHouse: boolean): string {
  if (inHouse) {
    return "In-house outlook from reported Comtrade history. Not TimesFM, not a live price, not a purchase order, and not a guaranteed profit.";
  }
  return `${TRADESAFE_PREDICTIONS_LABEL} from reported Comtrade values. This is a statistical projection, not a live price, not a purchase order, and not a guaranteed profit.`;
}

export function predictionDirectionLabel(direction: OutlookDirection): string {
  switch (direction) {
    case "rising":
      return "rising";
    case "falling":
      return "falling";
    case "stable":
      return "stable";
    default: {
      const _never: never = direction;
      return _never;
    }
  }
}

function evidenceKicker(category: ForecastEvidenceCategory): string {
  switch (category) {
    case "timesfm":
      return TRADESAFE_PREDICTIONS_LABEL;
    case "in-house":
      return TRADESAFE_PREDICTIONS_LABEL;
    default: {
      const _never: never = category;
      return _never;
    }
  }
}

export function publicForecastMethod(method: string): string {
  if (/times\s*fm|google\s*research|huggingface\.co\/google/i.test(method)) {
    return `${TRADESAFE_PREDICTIONS_LABEL} from reported Comtrade values. This is a statistical projection, not a purchase order.`;
  }
  return method;
}

export function outlookClaimsTimesfm(
  outlook: Pick<DemandOutlook, "usedTimesfm" | "evidenceCategory" | "provider" | "method" | "modelId">,
): boolean {
  return (
    outlook.usedTimesfm === true ||
    outlook.evidenceCategory === "timesfm" ||
    outlook.provider === "timesfm" ||
    /times\s*fm/i.test(outlook.method) ||
    /timesfm/i.test(outlook.modelId)
  );
}

export function timesfmLabelIsHonest(outlook: DemandOutlook): boolean {
  if (!outlookClaimsTimesfm(outlook)) return true;
  return (
    outlook.usedTimesfm === true &&
    outlook.evidenceCategory === "timesfm" &&
    outlook.provider === "timesfm" &&
    outlook.forecastValues.length > 0 &&
    Number.isFinite(outlook.value) &&
    /timesfm/i.test(outlook.modelId)
  );
}

export function forecastModelLabel(outlook: Pick<DemandOutlook, "usedTimesfm" | "evidenceCategory" | "modelId" | "modelVersion">): {
  kicker: string;
  name: string;
  inHouse: boolean;
} {
  const honestTimesfm =
    outlook.usedTimesfm && outlook.evidenceCategory === "timesfm" && /timesfm/i.test(outlook.modelId);
  const category: ForecastEvidenceCategory = honestTimesfm ? "timesfm" : "in-house";
  return {
    kicker: evidenceKicker(category),
    name: TRADESAFE_PREDICTIONS_LABEL,
    inHouse: !honestTimesfm,
  };
}

/** Provenance for traders must not name the vendor model. */
export function forecastSourceForOutlook(
  _outlook: Pick<DemandOutlook, "usedTimesfm" | "evidenceCategory" | "modelId" | "modelVersion">,
): { name: string; type: string; url: string } | null {
  return null;
}
