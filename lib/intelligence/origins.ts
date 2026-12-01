import { africaCountries } from "../africa-countries.ts";

const AFRICAN_NAMES = new Set(africaCountries.map(([name]) => name));

export function isAfricanCountry(name: string): boolean {
  return AFRICAN_NAMES.has(name);
}

function uniqueNames(names: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of names) {
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

/** Named African sending countries on a sourced card. Home (destination) is never an origin. */
export function africanOriginsOnCard(
  card: { countries: readonly string[]; origin?: string },
  home: string,
): string[] {
  const named = [...card.countries, ...(card.origin ? [card.origin] : [])];
  return uniqueNames(
    named.filter((name) => name !== home && AFRICAN_NAMES.has(name)),
  );
}

export function africanOriginsFromCards(
  cards: ReadonlyArray<{ countries: readonly string[]; origin?: string }>,
  home: string,
): string[] {
  return uniqueNames(cards.flatMap((card) => africanOriginsOnCard(card, home)));
}

export type AfricanOriginGroup = {
  origin: string;
  products: string[];
};

export function groupAfricanOrigins(
  cards: ReadonlyArray<{ product: string; countries: readonly string[]; origin?: string }>,
  home: string,
): AfricanOriginGroup[] {
  const byOrigin = new Map<string, string[]>();
  for (const card of cards) {
    for (const origin of africanOriginsOnCard(card, home)) {
      const products = byOrigin.get(origin) || [];
      if (!products.includes(card.product)) products.push(card.product);
      byOrigin.set(origin, products);
    }
  }
  return [...byOrigin.entries()].map(([origin, products]) => ({ origin, products }));
}
