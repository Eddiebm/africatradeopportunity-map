import { fetchAllowedJson, isAllowedFetchUrl } from "../http/allowlist.ts";

export const COMTRADE_HOST = "comtradeapi.un.org";
export const COMTRADE_UNAVAILABLE_COPY =
  "UN Comtrade public preview did not return official records for this query. We will not invent a chart. A paid Comtrade subscription key is not configured.";

export type ComtradePreviewRow = {
  period?: string | number;
  primaryValue?: number;
  netWgt?: number;
  cmdDesc?: string;
  isReported?: boolean;
  partnerCode?: number;
  partnerDesc?: string;
};

type FetchLike = typeof fetch;

export function previewAnnualUrl(period: string, reporter: string, hs: string): string {
  if (!/^\d{4}$/.test(period)) {
    throw new Error("Public preview allows one four-digit year per call.");
  }
  const cmd = hs.replace(/\D/g, "").slice(0, 6);
  const reporterCode = reporter.replace(/\D/g, "");
  return `https://${COMTRADE_HOST}/public/v1/preview/C/A/HS?period=${period}&reporterCode=${reporterCode}&partnerCode=0&flowCode=M&cmdCode=${cmd}&maxRecords=50&includeDesc=true`;
}

export function previewOfficialFlowUrl(
  period: string,
  reporter: string,
  partner: string,
  hs: string,
  flow: "X" | "M",
): string {
  if (!/^\d{4}$/.test(period)) {
    throw new Error("Public preview allows one four-digit year per call.");
  }
  const cmd = hs.replace(/\D/g, "").slice(0, 6);
  return `https://${COMTRADE_HOST}/public/v1/preview/C/A/HS?period=${period}&reporterCode=${reporter.replace(/\D/g, "")}&partnerCode=${partner.replace(/\D/g, "")}&flowCode=${flow}&cmdCode=${cmd}&maxRecords=50&includeDesc=true`;
}

export function assertPreviewUrl(url: string): void {
  if (!isAllowedFetchUrl(url)) {
    throw new Error("Comtrade URL host is not allowlisted.");
  }
  const parsed = new URL(url);
  if (parsed.hostname.toLowerCase() !== COMTRADE_HOST) {
    throw new Error("Comtrade URL host is not allowlisted.");
  }
  if (parsed.searchParams.has("aggregateBy")) {
    throw new Error("Public preview rejects aggregateBy.");
  }
  const period = parsed.searchParams.get("period") || "";
  if (period.includes(",")) {
    throw new Error("Public preview allows one period per call.");
  }
  const partner = parsed.searchParams.get("partnerCode") || "";
  if (partner.toLowerCase() === "all") {
    throw new Error("Public preview rejects a wildcard partner list.");
  }
}

export async function fetchPreviewRows(
  url: string,
  fetchImpl: FetchLike = fetch,
): Promise<{ rows: ComtradePreviewRow[]; error?: string; status: number }> {
  assertPreviewUrl(url);
  const first = await fetchAllowedJson(url, {}, fetchImpl);
  if (first.ok) {
    const data = (first.json as { data?: ComtradePreviewRow[] } | null)?.data;
    return { rows: Array.isArray(data) ? data : [], status: first.status };
  }
  return { rows: [], error: first.error || COMTRADE_UNAVAILABLE_COPY, status: first.status || 0 };
}
