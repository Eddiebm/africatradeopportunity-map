import { type PhysicalPlace, type PlaceKind } from "./types.ts";

export type OfferedPlace = PhysicalPlace & {
  product: string;
  when: string;
};

export function placeKindLabel(kind: PlaceKind): string {
  switch (kind) {
    case "market":
      return "Market";
    case "border_post":
      return "Border post";
    case "exchange":
      return "Exchange";
    case "yard":
      return "Yard";
    default: {
      const _never: never = kind;
      return _never;
    }
  }
}

export function marketTimeCopy(
  want: "buy" | "sell",
  monthLabel: string,
): string {
  switch (want) {
    case "buy":
      return `You can source here ${monthLabel}.`;
    case "sell":
      return `You can sell here ${monthLabel}.`;
    default: {
      const _never: never = want;
      return _never;
    }
  }
}

export function collectPhysicalPlaces(
  cards: Array<{ places?: PhysicalPlace[]; monthLabel: string; product: string }>,
  want: "buy" | "sell",
): OfferedPlace[] {
  const seen = new Set<string>();
  const out: OfferedPlace[] = [];
  for (const card of cards) {
    for (const place of card.places || []) {
      const key = `${place.name}|${place.place}|${place.kind}|${card.product}|${card.monthLabel}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        ...place,
        product: card.product,
        when: marketTimeCopy(want, card.monthLabel),
      });
    }
  }
  return out;
}
