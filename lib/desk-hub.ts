import { africaCountries } from "./africa-countries.ts";
import { FIRST_SKU_HOME } from "./reports/sku.ts";
import {
  deskStreamHref,
  deskStreamPath,
  streamFromWant,
  streamHref,
  streamQuery,
  type TradeStream,
} from "./trade-streams.ts";

export const EMAIL_UNVERIFIED_COPY =
  "Your email is not verified. We do not send a verification email yet. This is not a completed KYC check.";

export const DESK_EMPTY = {
  markets:
    "No sourced physical market or public board for this home. Empty is the desk, not hidden demand. We will not invent a market.",
  costs:
    "Unknown costs stay unknown, not $0. Holes are research gaps, not homework. HOLD until every required line is sourced or you type your figure. Not a quote and not a TradeSafe price.",
  predictions:
    "No reported series. We will not invent a chart. In-house outlook only — not TimesFM, not a live price, and not a guaranteed profit.",
  intelligence:
    "No extra avoid notes. Legal screens only — we will not invent a harvest calendar or a live counterparty.",
  deals:
    "No deal rooms yet. Open one only when you already have a named counterparty. TradeSafe does not hold trade funds. Not escrow.",
  quotes:
    "No live classifieds on this session. Empty is not hidden demand. A quote does not move money.",
} as const;

export const DESK_PRIMARY_IDS = [
  "home",
  "import",
  "supply",
  "markets",
  "costs",
  "predictions",
  "intelligence",
  "account",
] as const;

export type DeskPrimaryId = (typeof DESK_PRIMARY_IDS)[number];

export type DeskNavLink = {
  id: DeskPrimaryId;
  label: string;
  href: string;
};

const HOME_NAMES = africaCountries.map(([name]) => name);

const COUNTRY_ALIASES: Record<string, string> = {
  "ivory coast": "Côte d’Ivoire",
  "cote divoire": "Côte d’Ivoire",
  "cape verde": "Cabo Verde",
  swaziland: "Eswatini",
  drc: "DR Congo",
  "democratic republic of congo": "DR Congo",
  "congo kinshasa": "DR Congo",
  "congo brazzaville": "Republic of Congo",
  "sao tome": "São Tomé & Príncipe",
  "sao tome and principe": "São Tomé & Príncipe",
};

function foldCountry(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['’`]/g, "")
    .replace(/[^a-zA-Z]+/g, " ")
    .trim()
    .toLowerCase();
}

/** Map a signup country string onto a live home, or null if the trader must pick. */
export function resolveHomeCountry(raw: string | null | undefined): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
  const exact = HOME_NAMES.find((name) => name.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  const folded = foldCountry(trimmed);
  const aliased = COUNTRY_ALIASES[folded];
  if (aliased) return aliased;
  return HOME_NAMES.find((name) => foldCountry(name) === folded) ?? null;
}

export function deskHomeOrPicker(raw: string | null | undefined): string {
  return resolveHomeCountry(raw) || "";
}

export function deskQuery(home: string): string {
  return streamQuery(home);
}

export function reportHref(home: string, want?: "buy" | "sell", product?: string): string {
  if (want) return streamHref(streamFromWant(want), home, product);
  const query = streamQuery(home, product);
  return query ? `/report${query}` : "/report";
}

export function deskPrimaryNav(home: string, stream?: TradeStream | null): DeskNavLink[] {
  const q = deskQuery(home);
  const desk = stream ? `${deskStreamPath(stream)}${q}` : `/dashboard${q}`;
  return [
    { id: "home", label: "Home", href: "/" },
    { id: "import", label: "Importer", href: deskStreamHref("import", home) },
    { id: "supply", label: "Supplier", href: deskStreamHref("supply", home) },
    { id: "markets", label: "Markets", href: `${desk}#markets` },
    { id: "costs", label: "Costs", href: `${desk}#costs` },
    { id: "predictions", label: "Predictions", href: `${desk}#predictions` },
    { id: "intelligence", label: "Intelligence", href: `${desk}#intelligence` },
    { id: "account", label: "Account", href: "/account" },
  ];
}

export function defaultDeskHome(): string {
  return FIRST_SKU_HOME;
}
