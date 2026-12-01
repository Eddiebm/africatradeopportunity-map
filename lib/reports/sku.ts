/** Sellable country-report SKU. Checkout is specified, not live. */

export const PRODUCT_NAME = "TradeSafe Africa";

export const PRODUCT_LINE = "Country Report";

/** One sentence a stranger can read before using the desk. */
export const POSITIONING =
  "TradeSafe Africa offers a free cited country-intelligence desk for African importers and exporters — not escrow, not a verified buyer, not a harvest calendar we do not have. A paid report is not live.";

export const FIRST_SKU_HOME = "Ghana";

/**
 * Planned digital-good constant for constitution tests only.
 * Owner rejected USD 79 as what TradeSafe costs. Do not render. Do not charge.
 * Product is free until the owner sets a local price.
 */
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

/** Planned bundle constant. Same rule: not live, not displayed, not charged. */
export const BUNDLE_PRICE_USD = 149;

export const CHECKOUT_STATUS =
  "The desk is free. A paid digital report is not live. We do not ask for 79 dollars. Checkout is not live. Stripe is not wired and would never charge for a shipment.";

/** User-facing access copy. Never interpolate FIRST_SKU_PRICE_USD or BUNDLE_PRICE_USD. */
export const DESK_ACCESS_COPY = "The desk is free. A paid report is not live.";

export function hasSourcedFlows(home: string): boolean {
  return (SOURCED_FLOW_HOMES as readonly string[]).includes(home);
}
