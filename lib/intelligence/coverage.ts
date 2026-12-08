import { productDisplayName } from "../prices/catalog.ts";
import type { SourcedCostOffer } from "./cost-offers.ts";
import type { DeskBrief } from "./types.ts";

export const COVERAGE_FIELDS = ["origins", "season", "papers", "prices", "costs"] as const;

export type CoverageField = (typeof COVERAGE_FIELDS)[number];

export type CoverageStatus = "present" | "missing";

export type CoverageRow = {
  field: CoverageField;
  status: CoverageStatus;
  detail: string;
};

export type CoverageReport = {
  home: string;
  product: string;
  willNotInvent: string;
  rows: CoverageRow[];
};

export function coverageFieldLabel(field: CoverageField): string {
  switch (field) {
    case "origins":
      return "Origins";
    case "season":
      return "Season";
    case "papers":
      return "Papers";
    case "prices":
      return "Prices";
    case "costs":
      return "Costs";
    default: {
      const _never: never = field;
      return _never;
    }
  }
}

function uniqueSources(cards: readonly Pick<DeskBrief, "sources">[]): number {
  const seen = new Set<string>();
  for (const card of cards) {
    for (const source of card.sources) {
      const key = source.url || source.id || source.name;
      if (key) seen.add(key);
    }
  }
  return seen.size;
}

export function selectionCoverage(input: {
  home: string;
  product: string;
  originCount: number;
  cards: readonly Pick<DeskBrief, "monthLabel" | "months" | "sources" | "measured" | "status">[];
  offers: readonly SourcedCostOffer[];
}): CoverageReport {
  const display = productDisplayName(input.product);
  const paperCount = uniqueSources(input.cards);
  const seasonCards = input.cards.filter((card) => card.monthLabel && card.months.length > 0);
  const printOffers = input.offers.filter((offer) => offer.line === "print");
  const scheduleOffers = input.offers.filter((offer) => offer.unit === "percent" && offer.amountMinor == null);
  const dollarOffers = input.offers.filter((offer) => offer.amountMinor != null);

  const origins: CoverageRow =
    input.originCount > 0
      ? {
          field: "origins",
          status: "present",
          detail: `${input.originCount} sourced African origin${input.originCount === 1 ? "" : "s"}.`,
        }
      : {
          field: "origins",
          status: "missing",
          detail: display
            ? `No sourced African origins of ${display} into ${input.home}.`
            : `No sourced African origins into ${input.home}.`,
        };

  const season: CoverageRow = seasonCards.length
    ? {
        field: "season",
        status: "present",
        detail: seasonCards.map((card) => card.monthLabel).filter((label, i, all) => all.indexOf(label) === i).join("; "),
      }
    : {
        field: "season",
        status: "missing",
        detail: "No sourced harvest or import season for this selection.",
      };

  const papers: CoverageRow = paperCount
    ? {
        field: "papers",
        status: "present",
        detail: `${paperCount} cited source${paperCount === 1 ? "" : "s"} on the desk briefs.`,
      }
    : {
        field: "papers",
        status: "missing",
        detail: "No cited paper or official print is attached to this selection.",
      };

  const prices: CoverageRow =
    printOffers.length > 0 || input.cards.some((card) => card.status === "official_print" && card.measured)
      ? {
          field: "prices",
          status: "present",
          detail: "Recorded official print is on the desk. It is not a live bid.",
        }
      : {
          field: "prices",
          status: "missing",
          detail: "No sourced buy or sell price. We will not invent one.",
        };

  const costs: CoverageRow = dollarOffers.length
    ? {
        field: "costs",
        status: "present",
        detail: "Sourced cost amounts are on the desk.",
      }
    : scheduleOffers.length
      ? {
          field: "costs",
          status: "present",
          detail: "CET/VAT schedule percents are cited. Dollar amounts are still missing until you type them.",
        }
      : {
          field: "costs",
          status: "missing",
          detail: "No sourced cost schedule or amount. Unknown stays unknown, not $0.",
        };

  return {
    home: input.home,
    product: input.product,
    willNotInvent: "We will not invent.",
    rows: [origins, season, papers, prices, costs],
  };
}
