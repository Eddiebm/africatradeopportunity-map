import { sourcedCommodities } from "./intelligence/desk";
import { FEATURED_PRODUCTS, PRODUCT_OPTIONS, productDisplayName } from "./prices/catalog";

export type CommodityOption = {
  value: string;
  label: string;
  group: "sourced" | "all";
};

export function commodityDisplayName(value: string): string {
  return productDisplayName(value);
}

function commodityValue(product: string, hsCode: string): string {
  return hsCode ? `${hsCode} — ${product}` : product;
}

export function commodityOptions(home: string): CommodityOption[] {
  const sourced = sourcedCommodities(home);
  const sourcedKeys = new Set<string>();
  const options: CommodityOption[] = [];
  for (const row of sourced) {
    const value = commodityValue(row.product, row.hsCode);
    sourcedKeys.add(value.toLowerCase());
    sourcedKeys.add(row.product.toLowerCase());
    options.push({
      value,
      label: `${row.product} (sourced)`,
      group: "sourced",
    });
  }
  for (const row of PRODUCT_OPTIONS) {
    const display = productDisplayName(row).toLowerCase();
    if (sourcedKeys.has(row.toLowerCase()) || sourcedKeys.has(display)) continue;
    options.push({ value: row, label: row, group: "all" });
  }
  return options;
}

export function resolveCommodityValue(home: string, selected: string): string {
  if (!selected) return "";
  const options = commodityOptions(home);
  if (options.some((row) => row.value === selected)) return selected;
  const display = productDisplayName(selected).toLowerCase();
  const hit = options.find((row) => productDisplayName(row.value).toLowerCase() === display);
  return hit?.value || selected;
}

export function defaultCommodity(home: string): string {
  const first = sourcedCommodities(home)[0];
  return first ? commodityValue(first.product, first.hsCode) : FEATURED_PRODUCTS[0];
}

export function cardMatchesCommodity(
  card: { product: string; hsCode: string },
  selected: string,
): boolean {
  if (!selected) return true;
  const display = productDisplayName(selected);
  if (card.product === selected || card.product === display) return true;
  if (card.product.toLowerCase() === display.toLowerCase()) return true;
  const hs = selected.match(/^\d{2,6}/)?.[0];
  if (!hs) return false;
  return card.hsCode === hs || card.hsCode.startsWith(hs) || hs.startsWith(card.hsCode);
}

export function sourcedCommoditySelected(home: string, selected: string): boolean {
  if (!selected) return false;
  return sourcedCommodities(home).some((row) => cardMatchesCommodity(row, selected));
}
