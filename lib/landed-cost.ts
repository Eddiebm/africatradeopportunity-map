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

export function moneyLabel(amount: number | null, currency = "USD"): string {
  if (amount == null) return "Unknown";
  const minor = toMinorUnits(amount);
  if (minor == null) return "Unknown";
  const formatted = fromMinorUnits(minor).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  if (!currency || currency === "USD") return `$${formatted}`;
  return `${currency} ${formatted}`;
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

export const SCENARIO_LINES = ["kg", "purchase", "freight", "tax", "sell", "spoilage"] as const;

export type ScenarioLineId = (typeof SCENARIO_LINES)[number];

export type ScenarioInputs = Record<ScenarioLineId, number | null>;

export type ScenarioEconomics = {
  landed: number | null;
  surplus: number | null;
  breakEven: number | null;
  breakEvenPerKg: number | null;
  excluded: ScenarioLineId[];
  knowledge: KnowledgeState;
  decision: "HOLD" | "SCENARIO";
  label: "scenario";
};

const SCENARIO_COST_LINES: ScenarioLineId[] = ["purchase", "freight", "tax", "spoilage"];

function scenarioKnowledge(excluded: ScenarioLineId[]): KnowledgeState {
  if (excluded.length === SCENARIO_LINES.length) return "missing";
  if (excluded.length > 0) return "not-yet-known";
  return "supplied-unverified";
}

/**
 * Local-currency trader scenario. Totals are integer minor units.
 * Unknown lines stay unknown — never $0, never REFERENCE_LANES, never 12% spoilage.
 */
export function estimateScenarioEconomics(inputs: ScenarioInputs): ScenarioEconomics {
  const collected: Record<ScenarioLineId, number | null> = {
    kg: enteredWorksheetAmount(inputs.kg),
    purchase: enteredWorksheetAmount(inputs.purchase),
    freight: enteredWorksheetAmount(inputs.freight),
    tax: enteredWorksheetAmount(inputs.tax),
    sell: enteredWorksheetAmount(inputs.sell),
    spoilage: enteredWorksheetAmount(inputs.spoilage),
  };
  const excluded = SCENARIO_LINES.filter((id) => collected[id] == null);
  const purchase = collected.purchase;
  const freight = collected.freight;
  const tax = collected.tax;
  const spoilage = collected.spoilage;
  const sell = collected.sell;
  const kg = collected.kg;

  let landed: number | null = null;
  const costsReady = SCENARIO_COST_LINES.every((id) => collected[id] != null);
  if (costsReady && purchase != null && freight != null && tax != null && spoilage != null) {
    const purchaseMinor = toMinorUnits(purchase);
    const freightMinor = toMinorUnits(freight);
    const taxMinor = toMinorUnits(tax);
    if (purchaseMinor != null && freightMinor != null && taxMinor != null) {
      const spoilageMinor = Math.round((purchaseMinor * spoilage) / 100);
      landed = fromMinorUnits(purchaseMinor + freightMinor + taxMinor + spoilageMinor);
    }
  }

  let surplus: number | null = null;
  let breakEven: number | null = landed;
  let breakEvenPerKg: number | null = null;
  if (landed != null && sell != null) {
    const landedMinor = toMinorUnits(landed);
    const sellMinor = toMinorUnits(sell);
    if (landedMinor != null && sellMinor != null) {
      surplus = fromMinorUnits(sellMinor - landedMinor);
    }
  }
  if (landed != null && kg != null && kg > 0) {
    const landedMinor = toMinorUnits(landed);
    if (landedMinor != null) {
      breakEvenPerKg = fromMinorUnits(Math.round(landedMinor / kg));
    }
  }

  const moneyExcluded = excluded.filter((id) => id !== "kg");
  return {
    landed,
    surplus,
    breakEven,
    breakEvenPerKg,
    excluded,
    knowledge: scenarioKnowledge(excluded),
    decision: surplus != null && moneyExcluded.length === 0 ? "SCENARIO" : "HOLD",
    label: "scenario",
  };
}

/** Schedule arithmetic hint only. Never auto-fills the tax amount. Freight missing blocks VAT. */
export function scheduleTaxHint(input: {
  purchase: number | null;
  freight: number | null;
  cetPct: number | null;
  vatPct: number | null;
}): { duty: number | null; vat: number | null; tax: number | null } {
  const purchaseMinor = input.purchase == null ? null : toMinorUnits(input.purchase);
  const freightMinor = input.freight == null ? null : toMinorUnits(input.freight);
  const cet = input.cetPct;
  const vatPct = input.vatPct;
  let dutyMinor: number | null = null;
  let vatMinor: number | null = null;
  if (purchaseMinor != null && cet != null) {
    dutyMinor = Math.round((purchaseMinor * cet) / 100);
  }
  if (purchaseMinor != null && freightMinor != null && dutyMinor != null && vatPct != null) {
    vatMinor = Math.round(((purchaseMinor + freightMinor + dutyMinor) * vatPct) / 100);
  }
  const taxMinor = dutyMinor != null && vatMinor != null ? dutyMinor + vatMinor : null;
  return {
    duty: dutyMinor == null ? null : fromMinorUnits(dutyMinor),
    vat: vatMinor == null ? null : fromMinorUnits(vatMinor),
    tax: taxMinor == null ? null : fromMinorUnits(taxMinor),
  };
}
