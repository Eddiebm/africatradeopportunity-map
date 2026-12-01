export type Stance = "buy" | "sell" | "avoid";

/** What kind of fact this is. Quotes bind. Everything else is a screen. */
export type ClaimStatus = "quote" | "official_print" | "research_calendar" | "partner_share";

/** Directive §4 / S10 — epistemic status of a field. Absence is not a number. */
export const KNOWLEDGE_STATES = [
  "confirmed",
  "supplied-unverified",
  "missing",
  "not-yet-known",
  "not-applicable",
  "withheld",
] as const;

export type KnowledgeState = (typeof KNOWLEDGE_STATES)[number];

export function knowledgeFromClaim(status: ClaimStatus): KnowledgeState {
  switch (status) {
    case "quote":
      return "confirmed";
    case "official_print":
      return "confirmed";
    case "research_calendar":
      return "supplied-unverified";
    case "partner_share":
      return "supplied-unverified";
    default: {
      const _never: never = status;
      return _never;
    }
  }
}

export function knowledgeForValue(value: string | null | undefined): KnowledgeState {
  if (value == null) return "not-yet-known";
  if (!value.trim()) return "missing";
  return "supplied-unverified";
}

export function knowledgeLabel(state: KnowledgeState): string {
  switch (state) {
    case "confirmed":
      return "Confirmed";
    case "supplied-unverified":
      return "Supplied, unverified";
    case "missing":
      return "Missing";
    case "not-yet-known":
      return "Not yet known";
    case "not-applicable":
      return "Not applicable";
    case "withheld":
      return "Withheld";
    default: {
      const _never: never = state;
      return _never;
    }
  }
}

export type DeskSource = {
  id: string;
  name: string;
  publisher: string;
  /** Publication or legal as-of date (ISO). */
  asOf: string;
  url: string;
  /** What years the measurement covers, if different from asOf. */
  coverage: string;
};

/** Named physical venue already printed in a sourced brief — never invented. */
export type PlaceKind = "market" | "border_post" | "exchange" | "yard";

export type PhysicalPlace = {
  name: string;
  kind: PlaceKind;
  place: string;
};

export type DeskBrief = {
  id: string;
  stance: Stance;
  product: string;
  hsCode: string;
  countries: string[];
  months: number[];
  monthLabel: string;
  headline: string;
  why: string;
  watch: string;
  sources: DeskSource[];
  /** Named quantity or legal rule. If we cannot fill this, the brief must not ship. */
  measured: string;
  status: ClaimStatus;
  knowledge: KnowledgeState;
  origin?: string;
  destination?: string;
  /** Physical markets, yards, border posts named in this brief's sources. */
  places?: PhysicalPlace[];
};

export const ALL_YEAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function isCompleteBrief(brief: DeskBrief): boolean {
  return (
    brief.sources.length > 0 &&
    brief.sources.every((source) => Boolean(source.name && source.asOf && source.url)) &&
    Boolean(brief.measured) &&
    Boolean(brief.status) &&
    Boolean(brief.headline) &&
    Boolean(brief.why)
  );
}
