import {
  worksheetLineLabel,
  type WorksheetLineId,
  WORKSHEET_LINES,
} from "../landed-cost.ts";
import { CET_SOURCE, cetDuty, isEcowas, knownDestinationVat } from "../prices/tariffs.ts";
import { PUBLICATIONS } from "./publications.ts";
import { knowledgeFromClaim, type ClaimStatus, type DeskBrief, type KnowledgeState } from "./types.ts";

/** AES withdrew from ECOWAS on 29 January 2025. Do not treat CET as waived. */
const AES_LEFT_ECOWAS = new Set(["Burkina Faso", "Mali", "Niger"]);

const AES_LEVY = PUBLICATIONS.aesLevy2025;

export const RECORDED_UV_LABEL = "Recorded customs average / unit value";
export const RECORDED_UV_DISCLAIMER =
  "Knowledge: recorded. Not a supplier quote, not a buy price, and not this week's booth.";

export type CostOfferUnit = "percent" | "print";

export type SourcedCostOffer = {
  id: string;
  line: WorksheetLineId | "print";
  title: string;
  display: string;
  /** Dollar lines only. Rates and annual prints stay null — never a filled buy price. */
  amountMinor: number | null;
  ratePct: number | null;
  unit: CostOfferUnit;
  sourceName: string;
  sourceUrl: string;
  asOf: string;
  status: ClaimStatus;
  knowledge: KnowledgeState;
};

export type CostStackLine = {
  id: WorksheetLineId;
  title: string;
  kind: "offered" | "hole";
  offers: SourcedCostOffer[];
  gap: string | null;
};

export function costOfferTitle(line: WorksheetLineId | "print"): string {
  switch (line) {
    case "buy":
    case "sell":
    case "freight":
    case "border":
    case "loss":
    case "finance":
      return worksheetLineLabel(line).replace(/^./, (ch) => ch.toUpperCase());
    case "print":
      return "Recorded official print";
    default: {
      const _never: never = line;
      return _never;
    }
  }
}

/** Research-gap copy. Not a prompt to fill the desk. */
export function costLineGap(id: WorksheetLineId): string {
  switch (id) {
    case "buy":
      return "We do not have a supplier quote for this corridor — that is the gap. Recorded customs averages are not a buy price.";
    case "sell":
      return "We do not have a buyer bid for this corridor — that is the gap.";
    case "freight":
      return "We do not have freight for this corridor — that is the gap.";
    case "border":
      return "We do not have a duty or VAT schedule for this corridor — that is the gap.";
    case "loss":
      return "We do not have a published loss rate for this corridor — that is the gap.";
    case "finance":
      return "We do not have a bank FX quote for this corridor — that is the gap.";
    default: {
      const _never: never = id;
      return _never;
    }
  }
}

function pushOffer(offers: SourcedCostOffer[], seen: Set<string>, offer: SourcedCostOffer): void {
  if (seen.has(offer.id)) return;
  seen.add(offer.id);
  offers.push(offer);
}

/**
 * Official / schedule lines only. No fallback lane prices, no Comtrade unit values
 * as buy prices, no default freight or spoilage. Missing lines stay missing.
 * Attach a recorded UV only via recordedCustomsAverageOffer — never as amountMinor.
 */
export function sourcedCostOffers(cards: readonly Pick<
  DeskBrief,
  "id" | "hsCode" | "origin" | "destination" | "status" | "measured" | "sources"
>[]): SourcedCostOffer[] {
  const offers: SourcedCostOffer[] = [];
  const seen = new Set<string>();

  for (const card of cards) {
    if (card.hsCode) {
      const cet = cetDuty(card.hsCode);
      const aesNote =
        card.origin && AES_LEFT_ECOWAS.has(card.origin)
          ? " AES left ECOWAS on 29 January 2025 — do not assume duty-free."
          : "";
      pushOffer(offers, seen, {
        id: `cet:${cet.hsCode}:${cet.dutyPct}`,
        line: "border",
        title: costOfferTitle("border"),
        display: `${cet.dutyPct}% ECOWAS CET (${cet.band}) for HS ${cet.hsCode}. Schedule, not this week's booth.${aesNote}`,
        amountMinor: null,
        ratePct: cet.dutyPct,
        unit: "percent",
        sourceName: CET_SOURCE.name,
        sourceUrl: CET_SOURCE.url,
        asOf: CET_SOURCE.asOf,
        status: "official_print",
        knowledge: "confirmed",
      });
    }

    if (card.destination) {
      const vat = knownDestinationVat(card.destination);
      if (vat) {
        pushOffer(offers, seen, {
          id: `vat:${card.destination}:${vat.pct}`,
          line: "border",
          title: costOfferTitle("border"),
          display: `${vat.label} Schedule, not a filled dollar line.`,
          amountMinor: null,
          ratePct: vat.pct,
          unit: "percent",
          sourceName: vat.label,
          sourceUrl: vat.url,
          asOf: "2024-01-01",
          status: "official_print",
          knowledge: "confirmed",
        });
      }
    }

    if (
      card.origin &&
      card.destination &&
      isEcowas(card.origin) &&
      AES_LEFT_ECOWAS.has(card.destination)
    ) {
      pushOffer(offers, seen, {
        id: `aes-levy:${card.destination}:0.5`,
        line: "border",
        title: costOfferTitle("border"),
        display: `0.5% AES import levy on ECOWAS-origin goods entering ${card.destination}. Reported measure, not a filled dollar. Humanitarian aid excepted.`,
        amountMinor: null,
        ratePct: 0.5,
        unit: "percent",
        sourceName: AES_LEVY.name,
        sourceUrl: AES_LEVY.url,
        asOf: AES_LEVY.asOf,
        status: "official_print",
        knowledge: "supplied-unverified",
      });
    }

    if (card.status === "official_print" && card.measured && card.sources[0]) {
      const source = card.sources[0];
      pushOffer(offers, seen, {
        id: `print:${card.id}`,
        line: "print",
        title: costOfferTitle("print"),
        display: `${card.measured} Not a buy or sell price for this stack.`,
        amountMinor: null,
        ratePct: null,
        unit: "print",
        sourceName: source.name,
        sourceUrl: source.url,
        asOf: source.asOf,
        status: "official_print",
        knowledge: knowledgeFromClaim(card.status),
      });
    }
  }

  return offers;
}

/** CET/VAT schedule for an HS + destination even when no corridor card exists. Amounts stay blank. */
export function scheduleOffersForSelection(hsCode: string, destination: string): SourcedCostOffer[] {
  const offers: SourcedCostOffer[] = [];
  const seen = new Set<string>();
  const digits = hsCode.replace(/\D/g, "").slice(0, 6);
  if (digits.length >= 2 && isEcowas(destination)) {
    const cet = cetDuty(digits);
    pushOffer(offers, seen, {
      id: `cet:${cet.hsCode}:${cet.dutyPct}`,
      line: "border",
      title: costOfferTitle("border"),
      display: `${cet.dutyPct}% ECOWAS CET (${cet.band}) for HS ${cet.hsCode}. Schedule, not this week's booth.`,
      amountMinor: null,
      ratePct: cet.dutyPct,
      unit: "percent",
      sourceName: CET_SOURCE.name,
      sourceUrl: CET_SOURCE.url,
      asOf: CET_SOURCE.asOf,
      status: "official_print",
      knowledge: "confirmed",
    });
  }
  if (destination) {
    const vat = knownDestinationVat(destination);
    if (vat) {
      pushOffer(offers, seen, {
        id: `vat:${destination}:${vat.pct}`,
        line: "border",
        title: costOfferTitle("border"),
        display: `${vat.label} Schedule, not a filled dollar line.`,
        amountMinor: null,
        ratePct: vat.pct,
        unit: "percent",
        sourceName: vat.label,
        sourceUrl: vat.url,
        asOf: "2024-01-01",
        status: "official_print",
        knowledge: "confirmed",
      });
    }
  }
  return offers;
}

export function costOffersForSelection(
  cards: readonly Pick<DeskBrief, "id" | "hsCode" | "origin" | "destination" | "status" | "measured" | "sources">[],
  hsCode: string,
  destination: string,
): SourcedCostOffer[] {
  const fromCards = sourcedCostOffers(cards);
  if (fromCards.length) return fromCards;
  return scheduleOffersForSelection(hsCode, destination);
}

/**
 * Historical Comtrade unit value as knowledge — never a buy dollar.
 * Do not feed amountMinor. Do not label this as a supplier quote.
 */
export function recordedCustomsAverageOffer(input: {
  id: string;
  line: Extract<WorksheetLineId, "buy" | "sell">;
  usdPerKg: number;
  hsCode: string;
  origin: string;
  destination: string;
  period: string;
  sourceName: string;
  sourceUrl: string;
}): SourcedCostOffer {
  return {
    id: input.id,
    line: input.line,
    title: costOfferTitle(input.line),
    display: `${RECORDED_UV_LABEL}: $${input.usdPerKg.toFixed(2)}/kg for HS ${input.hsCode} (${input.origin} → ${input.destination}, ${input.period}). ${RECORDED_UV_DISCLAIMER}`,
    amountMinor: null,
    ratePct: null,
    unit: "print",
    sourceName: input.sourceName,
    sourceUrl: input.sourceUrl,
    asOf: input.period,
    status: "official_print",
    knowledge: "supplied-unverified",
  };
}

export function extraPrintOffers(offers: readonly SourcedCostOffer[]): SourcedCostOffer[] {
  return offers.filter((offer) => offer.line === "print");
}

export function costStackLines(offers: readonly SourcedCostOffer[]): CostStackLine[] {
  return WORKSHEET_LINES.map((id) => {
    const lineOffers = offers.filter((offer) => offer.line === id);
    const offered = lineOffers.length > 0;
    return {
      id,
      title: costOfferTitle(id),
      kind: offered ? "offered" : "hole",
      offers: lineOffers,
      gap: offered ? null : costLineGap(id),
    };
  });
}

/** Dollar lines with no sourced amount stay holes. They do not unlock profit. */
export function unsourcedMoneyLines(offers: readonly SourcedCostOffer[]): WorksheetLineId[] {
  const filled = new Set(
    offers.filter((offer) => offer.amountMinor != null).map((offer) => offer.line),
  );
  return WORKSHEET_LINES.filter((id) => !filled.has(id));
}

export function costHoldCopy(input: {
  offeredTitles: string[];
  unknownTitles: string[];
  decision: "HOLD" | "ARITHMETIC";
}): string {
  if (input.decision === "ARITHMETIC") {
    return "Arithmetic on your figures — not a quote.";
  }
  const known = input.offeredTitles.length
    ? `Offered (sourced): ${input.offeredTitles.join(", ")}.`
    : "Nothing sourced on this corridor.";
  const unknown = input.unknownTitles.length
    ? ` Unknown for arithmetic: ${input.unknownTitles.join(", ")}.`
    : "";
  return `HOLD. ${known}${unknown} We will not invent a profit from mixed unknown lines. Not $0.`;
}

export function scenarioHoldCopy(input: {
  currency: string;
  unknownTitles: string[];
  decision: "HOLD" | "SCENARIO";
}): string {
  if (input.decision === "SCENARIO") {
    return "Scenario arithmetic on your figures — not a quote, not TradeSafe profit.";
  }
  const unknown = input.unknownTitles.length
    ? ` Unknown: ${input.unknownTitles.join(", ")}.`
    : "";
  return `HOLD. This is a scenario in ${input.currency}, not a quote.${unknown} Unknown stays unknown, not $0.`;
}
