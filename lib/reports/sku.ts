/** Sellable country-report SKU. Checkout is specified, not live. */

export const PRODUCT_NAME = "TradeSafe Africa";

export const PRODUCT_LINE = "Country Report";

/** One sentence a stranger can read before paying. */
export const POSITIONING =
  "TradeSafe Africa sells cited country intelligence reports for African importers and exporters — not escrow, not a verified buyer, not a harvest calendar we do not have.";

export const FIRST_SKU_HOME = "Ghana";

/** Planned digital-good price. Do not charge until Stripe is wired. */
export const FIRST_SKU_PRICE_USD = 79;

/** Homes that currently have at least one sourced buy or sell corridor (not legal-only). */
export const SOURCED_FLOW_HOMES = [
  "Ghana",
  "Burkina Faso",
  "Niger",
  "Côte d’Ivoire",
  "Benin",
  "Togo",
  "Mali",
  "Guinea",
  "Nigeria",
  "Namibia",
] as const;

export const BUNDLE_HOMES = ["Ghana", "Burkina Faso", "Niger"] as const;

export const BUNDLE_PRICE_USD = 149;

export const CHECKOUT_STATUS =
  "Paid PDF checkout is not live. Stripe would take payment for this digital report, never for a shipment. This page is the report.";

export function hasSourcedFlows(home: string): boolean {
  return (SOURCED_FLOW_HOMES as readonly string[]).includes(home);
}
