import { comtradeCodeByName, iso2ByName } from "../africa-countries.ts";
import { resolveDemandOutlook } from "../forecast/provider.ts";
import { publicForecastMethod } from "../forecast/labels.ts";
import type { ForecastRuntimeConfig, SeriesPoint } from "../forecast/types.ts";
import { fetchAllowedJson } from "../http/allowlist.ts";
import { COMTRADE_UNAVAILABLE_COPY, fetchPreviewRows, previewAnnualUrl, type ComtradePreviewRow } from "./client.ts";
import { lastGoodSnapshot } from "./snapshot.ts";

type FetchLike = typeof fetch;

export type ImportIntelBody = {
  country: string;
  hs: string;
  product: string;
  recordStatus: "live" | "last-good";
  asOf: string;
  annual: Array<{ period: string; value: number; netWeightKg: number; status: string }>;
  current: {
    year: number;
    monthsReported: number;
    value: number;
    annualizedValue: number;
    status: string;
  };
  outlook: Record<string, unknown>;
  supply: {
    period: number;
    worldImports: number;
    africanSuppliers: Array<{ country: string; value: number; netWeightKg: number; share: number; status: string }>;
    status: string;
  };
  sources: Array<{ name: string; type: string; url: string }>;
  warnings: string[];
};

export type ImportIntelResult =
  | { ok: true; status: 200; body: ImportIntelBody }
  | { ok: false; status: 400 | 503; error: string; source: string };

function annualYears(now: Date): string[] {
  const year = now.getUTCFullYear();
  return Array.from({ length: 6 }, (_, i) => String(year - 6 + i));
}

function rowStatus(rows: ComtradePreviewRow[]): string {
  if (!rows.length) return "not-reported";
  return rows.every((row) => row.isReported !== false) ? "official" : "official-estimated";
}

async function optionalWorldBank(
  iso2: string,
  code: string,
  fetchImpl: FetchLike,
): Promise<{ value: number; period: string; url: string }> {
  const url = `https://api.worldbank.org/v2/country/${iso2}/indicator/${code}?format=json&per_page=8`;
  const result = await fetchAllowedJson(url, {}, fetchImpl);
  if (!result.ok) return { value: 0, period: "", url };
  const body = result.json as [unknown, Array<{ date: string; value: number | null }> | undefined];
  const found = body?.[1]?.find((row) => row.value !== null);
  return { value: found?.value || 0, period: found?.date || "", url };
}

function emptySuppliers(period: number, worldImports: number) {
  return {
    period,
    worldImports,
    africanSuppliers: [] as ImportIntelBody["supply"]["africanSuppliers"],
    status: "preview-has-no-partner-breakdown",
  };
}

export async function loadImportIntelligence(input: {
  country: string;
  hs: string;
  forecast: ForecastRuntimeConfig;
  now?: Date;
  fetchImpl?: FetchLike;
}): Promise<ImportIntelResult> {
  const now = input.now ?? new Date();
  const fetchImpl = input.fetchImpl ?? fetch;
  const country = input.country;
  const hs = input.hs.replace(/\D/g, "").slice(0, 6);
  const reporter = comtradeCodeByName[country];
  const iso2 = iso2ByName[country];
  if (!reporter || hs.length < 2) {
    return { ok: false, status: 400, error: "Select an African country and HS-coded product.", source: "" };
  }

  const year = now.getUTCFullYear();
  const periods = annualYears(now);
  const liveByPeriod = new Map<string, ComtradePreviewRow[]>();
  let liveCalls = 0;
  let liveFailures = 0;
  let lastUrl = "";
  let product = `HS ${hs}`;

  for (const period of periods) {
    const url = previewAnnualUrl(period, reporter, hs);
    lastUrl = url;
    liveCalls += 1;
    const fetched = await fetchPreviewRows(url, fetchImpl);
    if (fetched.error) {
      liveFailures += 1;
      if (fetched.status === 429 || fetched.error === "RATE_LIMIT") break;
      continue;
    }
    liveByPeriod.set(period, fetched.rows);
    const desc = fetched.rows[0]?.cmdDesc;
    if (desc) product = desc;
  }

  const snapshot = lastGoodSnapshot(country, hs);
  const usedLive = liveByPeriod.size > 0;
  const usedSnapshot = !usedLive && snapshot != null;

  if (!usedLive && !usedSnapshot) {
    return { ok: false, status: 503, error: COMTRADE_UNAVAILABLE_COPY, source: lastUrl };
  }

  const annual = periods.map((period) => {
    if (usedLive) {
      const found = liveByPeriod.get(period) || [];
      if (!liveByPeriod.has(period) && snapshot) {
        const snap = snapshot.annual.filter((row) => row.period === period);
        if (snap.length) {
          return {
            period,
            value: snap.reduce((sum, row) => sum + row.primaryValue, 0),
            netWeightKg: snap.reduce((sum, row) => sum + row.netWgt, 0),
            status: "last-good",
          };
        }
      }
      return {
        period,
        value: found.reduce((sum, row) => sum + (row.primaryValue || 0), 0),
        netWeightKg: found.reduce((sum, row) => sum + (row.netWgt || 0), 0),
        status: liveByPeriod.has(period) ? rowStatus(found) : "not-reported",
      };
    }
    const snap = snapshot?.annual.filter((row) => row.period === period) || [];
    return {
      period,
      value: snap.reduce((sum, row) => sum + row.primaryValue, 0),
      netWeightKg: snap.reduce((sum, row) => sum + row.netWgt, 0),
      status: snap.length ? "last-good" : "not-reported",
    };
  });

  if (snapshot?.product && (product === `HS ${hs}` || !usedLive)) product = snapshot.product;

  const [populationGrowth, gdpGrowth] = iso2
    ? await Promise.all([
        optionalWorldBank(iso2, "SP.POP.GROW", fetchImpl),
        optionalWorldBank(iso2, "NY.GDP.MKTP.KD.ZG", fetchImpl),
      ])
    : [
        { value: 0, period: "", url: "" },
        { value: 0, period: "", url: "" },
      ];

  const outlook = await resolveDemandOutlook(
    {
      annual: annual.map((row) => ({ period: row.period, value: row.value })),
      monthly: [] as SeriesPoint[],
      year,
      annualizedCurrent: 0,
      monthsReported: 0,
      drivers: { populationGrowth, gdpGrowth },
    },
    input.forecast,
    fetchImpl,
  );

  const lastAnnual = [...annual].reverse().find((row) => row.value > 0);
  const worldImports = lastAnnual?.value || 0;
  const asOf = usedLive ? now.toISOString().slice(0, 10) : snapshot?.asOf || "";
  const recordStatus = usedLive ? "live" : "last-good";

  const warnings = [
    "Future demand is a projection, not a purchase order.",
    "Missing official records do not prove that no formal or informal imports occurred.",
    "Current-year monthly records were not fetched. Public preview allows one period per call; we will not invent a month.",
    "TradeSafe Predictions is a statistical projection of reported Comtrade series. It is not verified buyer demand.",
    "Public preview does not return a partner breakdown. African supplier shares are not invented.",
  ];
  if (recordStatus === "last-good") {
    warnings.unshift(`Serving last-good official preview as of ${asOf}. Live Comtrade was unavailable.`);
  }
  if (usedLive && liveFailures) {
    warnings.unshift(
      `${liveFailures} of ${liveCalls} live year calls failed. Missing years are not invented; last-good fills only dated snapshot years.`,
    );
  }

  const firstUrl = previewAnnualUrl(periods[0] || String(year - 1), reporter, hs);

  return {
    ok: true,
    status: 200,
    body: {
      country,
      hs,
      product,
      recordStatus,
      asOf,
      annual,
      current: {
        year,
        monthsReported: 0,
        value: 0,
        annualizedValue: 0,
        status: "monthly-not-requested",
      },
      outlook: { ...outlook, method: publicForecastMethod(outlook.method) },
      supply: emptySuppliers(year - 1, worldImports),
      sources: [
        { name: "UN Comtrade public preview", type: "official trade", url: firstUrl },
        { name: "World Bank Open Data", type: "official development indicators", url: populationGrowth.url },
      ],
      warnings,
    },
  };
}
