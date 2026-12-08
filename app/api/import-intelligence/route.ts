import { env } from "cloudflare:workers";
import { loadImportIntelligence } from "../../../lib/comtrade/intel";
import { forecastConfigFromEnv } from "../../../lib/forecast/provider";
import type { ForecastEnvLike } from "../../../lib/forecast/types";

export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const country = query.get("country") || "";
  const hs = (query.get("hs") || "").replace(/\D/g, "").slice(0, 6);
  const result = await loadImportIntelligence({
    country,
    hs,
    forecast: forecastConfigFromEnv(env as typeof env & ForecastEnvLike),
  });
  if (result.ok) return Response.json(result.body);
  return Response.json({ error: result.error, source: result.source }, { status: result.status });
}
