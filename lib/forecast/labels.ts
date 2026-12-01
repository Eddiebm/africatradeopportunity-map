import { type DemandOutlook, type ForecastEvidenceCategory } from "./types.ts";

/** User-facing product name. Engine identity stays in evidenceCategory / modelId. */
export const TRADESAFE_PREDICTIONS_LABEL = "TradeSafe Predictions";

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
