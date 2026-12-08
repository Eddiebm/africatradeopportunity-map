/** Integer minor-unit money. Do not store `unitPrice * quantity` IEEE floats. */

export const USD_MINOR_SCALE = 100;

export type GoodsTotalUnknownReason = "missing-unit-price" | "missing-quantity" | "non-positive";

export type GoodsTotal =
  | { status: "known"; major: number; minor: number }
  | { status: "unknown"; reason: GoodsTotalUnknownReason };

function asFiniteNumber(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "boolean") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    return value;
  }
  const text = String(value).trim();
  if (text === "") return null;
  const n = Number(text);
  if (!Number.isFinite(n)) return null;
  return n;
}

/** Missing, blank, or non-numeric is unknown — never silent 0. */
export function parseMoneyMajor(value: unknown): number | null {
  return asFiniteNumber(value);
}

/** Quantity is not money. Missing/blank is unknown, not 0 tonnes. */
export function parsePositiveQuantity(value: unknown): number | null {
  const n = asFiniteNumber(value);
  if (n == null || n <= 0) return null;
  return n;
}

export function toMinorUnits(major: number): number | null {
  if (!Number.isFinite(major)) return null;
  return Math.round(major * USD_MINOR_SCALE);
}

export function fromMinorUnits(minor: number): number {
  return minor / USD_MINOR_SCALE;
}

export function goodsTotalFromQuote(unitPrice: unknown, quantity: unknown): GoodsTotal {
  const price = parseMoneyMajor(unitPrice);
  const qty = parsePositiveQuantity(quantity);
  if (price == null) return { status: "unknown", reason: "missing-unit-price" };
  if (qty == null) return { status: "unknown", reason: "missing-quantity" };
  if (price <= 0) return { status: "unknown", reason: "non-positive" };
  const unitMinor = toMinorUnits(price);
  if (unitMinor == null || unitMinor <= 0) return { status: "unknown", reason: "non-positive" };
  const minor = Math.round(unitMinor * qty);
  if (minor <= 0) return { status: "unknown", reason: "non-positive" };
  return { status: "known", major: fromMinorUnits(minor), minor };
}

export function unknownGoodsTotalMessage(reason: GoodsTotalUnknownReason): string {
  switch (reason) {
    case "missing-unit-price":
      return "Unit price is missing. It is not $0 and a goods total will not be invented.";
    case "missing-quantity":
      return "Quantity is missing. A goods total will not be invented from an incomplete quote.";
    case "non-positive":
      return "Unit price and quantity must be greater than zero. Missing values are not $0.";
    default: {
      const _never: never = reason;
      return _never;
    }
  }
}

export function moneyMajorLabel(amount: number | null, currency = "USD"): string {
  if (amount == null) return "Unknown";
  return `${currency} ${amount.toLocaleString()}`;
}

/** ISO 4217 labels only — not an FX rate and not a bank quote. */
const LOCAL_CURRENCY_BY_COUNTRY: Record<string, string> = {
  Algeria: "DZD",
  Angola: "AOA",
  Benin: "XOF",
  Botswana: "BWP",
  "Burkina Faso": "XOF",
  Burundi: "BIF",
  "Cabo Verde": "CVE",
  Cameroon: "XAF",
  "Central African Republic": "XAF",
  Chad: "XAF",
  Comoros: "KMF",
  "Republic of Congo": "XAF",
  "Côte d’Ivoire": "XOF",
  "DR Congo": "CDF",
  Djibouti: "DJF",
  Egypt: "EGP",
  "Equatorial Guinea": "XAF",
  Eritrea: "ERN",
  Eswatini: "SZL",
  Ethiopia: "ETB",
  Gabon: "XAF",
  Gambia: "GMD",
  Ghana: "GHS",
  Guinea: "GNF",
  "Guinea-Bissau": "XOF",
  Kenya: "KES",
  Lesotho: "LSL",
  Liberia: "LRD",
  Libya: "LYD",
  Madagascar: "MGA",
  Malawi: "MWK",
  Mali: "XOF",
  Mauritania: "MRU",
  Mauritius: "MUR",
  Morocco: "MAD",
  Mozambique: "MZN",
  Namibia: "NAD",
  Niger: "XOF",
  Nigeria: "NGN",
  Rwanda: "RWF",
  "São Tomé & Príncipe": "STN",
  Senegal: "XOF",
  Seychelles: "SCR",
  "Sierra Leone": "SLE",
  Somalia: "SOS",
  "South Africa": "ZAR",
  "South Sudan": "SSP",
  Sudan: "SDG",
  Tanzania: "TZS",
  Togo: "XOF",
  Tunisia: "TND",
  Uganda: "UGX",
  Zambia: "ZMW",
  Zimbabwe: "ZWG",
};

/** Country → local currency code. Missing stays missing — we do not invent FX. */
export function localCurrencyForCountry(country: string): string | null {
  return LOCAL_CURRENCY_BY_COUNTRY[country] || null;
}
