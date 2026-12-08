import { comtradeCodeByName } from "../../../lib/africa-countries";
import { COMTRADE_UNAVAILABLE_COPY, fetchPreviewRows, previewOfficialFlowUrl } from "../../../lib/comtrade/client";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.searchParams.get("origin") || "";
  const destination = url.searchParams.get("destination") || "";
  const hs = (url.searchParams.get("hs") || "").replace(/\D/g, "").slice(0, 6);
  const originCode = comtradeCodeByName[origin];
  const destinationCode = comtradeCodeByName[destination];
  if (!originCode || !destinationCode || hs.length < 2) {
    return Response.json(
      { error: "Official live lookup currently covers African reporters with an HS code." },
      { status: 400 },
    );
  }
  const source = previewOfficialFlowUrl("2024", originCode, destinationCode, hs, "X");
  const fetched = await fetchPreviewRows(source);
  if (fetched.error) {
    return Response.json({ error: COMTRADE_UNAVAILABLE_COPY, sourceUrl: source }, { status: 503 });
  }
  const rows = fetched.rows;
  const value = rows.reduce((sum, row) => sum + (row.primaryValue || 0), 0);
  const weight = rows.reduce((sum, row) => sum + (row.netWgt || 0), 0);
  return Response.json({
    status: rows.length ? "official" : "not-reported",
    source: "UN Comtrade public preview",
    period: "2024",
    origin,
    destination,
    hs,
    value,
    netWeightKg: weight,
    records: rows.length,
    sourceUrl: source,
    warning: rows.length
      ? null
      : "No matching record returned; this is not proof that no informal trade occurred.",
  });
}
