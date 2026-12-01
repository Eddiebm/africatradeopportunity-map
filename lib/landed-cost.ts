import type { KnowledgeState } from "./intelligence/types.ts";
import { fromMinorUnits, toMinorUnits } from "./money.ts";

export type DealCostLines = {
  supplierCost?: number | null;
  expectedRevenue?: number | null;
  freight?: number | null;
  borderTaxes?: number | null;
  inspection?: number | null;
  insurance?: number | null;
  financeFx?: number | null;
  lossPercent?: number | null;
  contingency?: number | null;
};

export type CostComponentId =
  | "supplierCost"
  | "freight"
  | "borderTaxes"
  | "inspection"
  | "insurance"
  | "financeFx"
  | "lossPercent"
  | "contingency"
  | "expectedRevenue";

const COST_COMPONENTS: CostComponentId[] = [
  "supplierCost",
  "freight",
  "borderTaxes",
  "inspection",
  "insurance",
  "financeFx",
  "lossPercent",
  "contingency",
  "expectedRevenue",
];

const REQUIRED_FOR_LANDED: CostComponentId[] = ["supplierCost", "freight"];

/**
 * This tree's intake writes 0 for blank fields (and never collects
 * insurance/inspection/contingency). 0 is therefore uncollected, not a
 * known premium — origin/main's "unknown is excluded" pattern.
 */
function collectedAmount(value: number | null | undefined): number | null {
  if (value == null || Number.isNaN(value) || value === 0) return null;
  return value;
}

export type DealEconomics = {
  landed: number | null;
  revenue: number | null;
  profit: number | null;
  excluded: CostComponentId[];
  knowledge: KnowledgeState;
};

function economicsKnowledge(excluded: CostComponentId[]): KnowledgeState {
  if (excluded.length === COST_COMPONENTS.length) return "missing";
  if (excluded.length > 0) return "not-yet-known";
  return "supplied-unverified";
}

export function estimateDealEconomics(cost?: DealCostLines | null): DealEconomics {
  const lines = cost ?? {};
  const supplierCost = collectedAmount(lines.supplierCost);
  const freight = collectedAmount(lines.freight);
  const borderTaxes = collectedAmount(lines.borderTaxes);
  const inspection = collectedAmount(lines.inspection);
  const insurance = collectedAmount(lines.insurance);
  const financeFx = collectedAmount(lines.financeFx);
  const lossPercent = collectedAmount(lines.lossPercent);
  const contingency = collectedAmount(lines.contingency);
  const revenue = collectedAmount(lines.expectedRevenue);

  const collected: Record<CostComponentId, number | null> = {
    supplierCost,
    freight,
    borderTaxes,
    inspection,
    insurance,
    financeFx,
    lossPercent,
    contingency,
    expectedRevenue: revenue,
  };

  const excluded = COST_COMPONENTS.filter((id) => collected[id] == null);
  const landedReady = REQUIRED_FOR_LANDED.every((id) => collected[id] != null);

  let landed: number | null = null;
  if (landedReady && supplierCost != null && freight != null) {
    landed = supplierCost + freight;
    if (borderTaxes != null) landed += borderTaxes;
    if (inspection != null) landed += inspection;
    if (insurance != null) landed += insurance;
    if (financeFx != null) landed += financeFx;
    if (contingency != null) landed += contingency;
    if (lossPercent != null) landed += (supplierCost * lossPercent) / 100;
  }

  const profit = excluded.length === 0 && landed != null && revenue != null ? revenue - landed : null;

  return {
    landed,
    revenue,
    profit,
    excluded,
    knowledge: economicsKnowledge(excluded),
  };
}

export function moneyLabel(amount: number | null): string {
  if (amount == null) return "Unknown";
  const minor = toMinorUnits(amount);
  if (minor == null) return "Unknown";
  return `$${fromMinorUnits(minor).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export type WorksheetLineId = "buy" | "sell" | "freight" | "border" | "loss" | "finance";

export const WORKSHEET_LINES: WorksheetLineId[] = ["buy", "sell", "freight", "border", "loss", "finance"];

const WORKSHEET_COST_LINES: WorksheetLineId[] = ["buy", "freight", "border", "loss", "finance"];

export type WorksheetInputs = Record<WorksheetLineId, number | null>;

export type WorksheetEconomics = {
  landed: number | null;
  implied: number | null;
  excluded: WorksheetLineId[];
  knowledge: KnowledgeState;
  decision: "HOLD" | "ARITHMETIC";
};

/** Empty / non-numeric is unknown. A typed 0 is a supplied figure, not a blank. */
export function parseWorksheetField(raw: string): number | null {
  const text = raw.trim();
  if (text === "") return null;
  const n = Number(text);
  if (!Number.isFinite(n)) return null;
  return n;
}

function enteredWorksheetAmount(value: number | null | undefined): number | null {
  if (value == null || Number.isNaN(value)) return null;
  return value;
}

function worksheetKnowledge(excluded: WorksheetLineId[]): KnowledgeState {
  if (excluded.length === WORKSHEET_LINES.length) return "missing";
  if (excluded.length > 0) return "not-yet-known";
  return "supplied-unverified";
}

export function worksheetLineLabel(id: WorksheetLineId): string {
  switch (id) {
    case "buy":
      return "supplier cost";
    case "sell":
      return "expected buyer revenue";
    case "freight":
      return "freight";
    case "border":
      return "duty, VAT, border";
    case "loss":
      return "loss / spoilage";
    case "finance":
      return "finance / FX";
    default: {
      const _never: never = id;
      return _never;
    }
  }
}

/**
 * Trader worksheet: only the six typed lines. Insurance/inspection are
 * not on this form (not-applicable), so they must not force $0 profit.
 * Missing typed lines stay excluded; incomplete arithmetic is HOLD.
 * Money is integer minor units — not `unitPrice * quantity` IEEE floats.
 */
export function estimateWorksheetEconomics(inputs: WorksheetInputs): WorksheetEconomics {
  const collected: Record<WorksheetLineId, number | null> = {
    buy: enteredWorksheetAmount(inputs.buy),
    sell: enteredWorksheetAmount(inputs.sell),
    freight: enteredWorksheetAmount(inputs.freight),
    border: enteredWorksheetAmount(inputs.border),
    loss: enteredWorksheetAmount(inputs.loss),
    finance: enteredWorksheetAmount(inputs.finance),
  };
  const excluded = WORKSHEET_LINES.filter((id) => collected[id] == null);
  const costsReady = WORKSHEET_COST_LINES.every((id) => collected[id] != null);
  const buy = collected.buy;
  const freight = collected.freight;
  const border = collected.border;
  const loss = collected.loss;
  const finance = collected.finance;
  const sell = collected.sell;

  let landed: number | null = null;
  if (costsReady && buy != null && freight != null && border != null && loss != null && finance != null) {
    const buyMinor = toMinorUnits(buy);
    const freightMinor = toMinorUnits(freight);
    const borderMinor = toMinorUnits(border);
    const financeMinor = toMinorUnits(finance);
    if (buyMinor != null && freightMinor != null && borderMinor != null && financeMinor != null) {
      const lossMinor = Math.round((buyMinor * loss) / 100);
      landed = fromMinorUnits(buyMinor + freightMinor + borderMinor + financeMinor + lossMinor);
    }
  }

  let implied: number | null = null;
  if (landed != null && sell != null) {
    const landedMinor = toMinorUnits(landed);
    const sellMinor = toMinorUnits(sell);
    if (landedMinor != null && sellMinor != null) {
      implied = fromMinorUnits(sellMinor - landedMinor);
    }
  }
  return {
    landed,
    implied,
    excluded,
    knowledge: worksheetKnowledge(excluded),
    decision: implied != null && excluded.length === 0 ? "ARITHMETIC" : "HOLD",
  };
}
