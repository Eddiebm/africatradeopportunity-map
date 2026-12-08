export type LaneSeed = {
  product: string;
  hsCode: string;
  origin: string;
  destination: string;
  unit: string;
  shipmentKg: number;
  buy: number;
  sell: number;
  freight: number;
  border: number;
  loss: number;
  finance: number;
  signal: string;
  docs: string[];
};

/** Corridor names only. Seed dollars are zero — never a quote. */
export const REFERENCE_LANES: LaneSeed[] = [
  {
    product: "0703 — Onions",
    hsCode: "0703",
    origin: "Burkina Faso",
    destination: "Ghana",
    unit: "sourced-only",
    shipmentKg: 0,
    buy: 0,
    sell: 0,
    freight: 0,
    border: 0,
    loss: 0,
    finance: 0,
    signal: "Empty harvest — no sourced unit values. Not a quote or price.",
    docs: ["commercial invoice", "ECOWAS proof of origin", "phytosanitary certificate", "customs declaration"],
  },
  {
    product: "0102 — Live cattle",
    hsCode: "0102",
    origin: "Burkina Faso",
    destination: "Ghana",
    unit: "sourced-only",
    shipmentKg: 0,
    buy: 0,
    sell: 0,
    freight: 0,
    border: 0,
    loss: 0,
    finance: 0,
    signal: "Empty harvest — no sourced unit values. Not a quote or price.",
    docs: ["veterinary health certificate", "movement permit", "ECOWAS origin evidence", "customs declaration"],
  },
  {
    product: "2523 — Cement",
    hsCode: "2523",
    origin: "Ghana",
    destination: "Burkina Faso",
    unit: "sourced-only",
    shipmentKg: 0,
    buy: 0,
    sell: 0,
    freight: 0,
    border: 0,
    loss: 0,
    finance: 0,
    signal: "Empty harvest — no sourced unit values. Not a quote or price.",
    docs: ["commercial invoice", "ETLS certificate for approved product", "standards conformity", "transit/customs declaration"],
  },
  {
    product: "7208 — Flat-rolled steel",
    hsCode: "7208",
    origin: "Ghana",
    destination: "Burkina Faso",
    unit: "sourced-only",
    shipmentKg: 0,
    buy: 0,
    sell: 0,
    freight: 0,
    border: 0,
    loss: 0,
    finance: 0,
    signal: "Empty harvest — no sourced unit values. Not a quote or price.",
    docs: ["commercial invoice", "certificate of origin", "standards documentation", "customs declaration"],
  },
  {
    product: "0702 — Tomatoes",
    hsCode: "0702",
    origin: "Burkina Faso",
    destination: "Ghana",
    unit: "sourced-only",
    shipmentKg: 0,
    buy: 0,
    sell: 0,
    freight: 0,
    border: 0,
    loss: 0,
    finance: 0,
    signal: "Empty harvest — no sourced unit values. Not a quote or price.",
    docs: ["phytosanitary certificate", "commercial invoice", "agricultural origin evidence", "customs declaration"],
  },
  {
    product: "1801 — Cocoa beans",
    hsCode: "1801",
    origin: "Ghana",
    destination: "Togo",
    unit: "sourced-only",
    shipmentKg: 0,
    buy: 0,
    sell: 0,
    freight: 0,
    border: 0,
    loss: 0,
    finance: 0,
    signal: "Empty harvest — no sourced unit values. Not a quote or price.",
    docs: ["licensed cocoa export approval", "quality certificate", "certificate of origin", "customs declaration"],
  },
  {
    product: "2501 — Salt",
    hsCode: "2501",
    origin: "Ghana",
    destination: "Burkina Faso",
    unit: "sourced-only",
    shipmentKg: 0,
    buy: 0,
    sell: 0,
    freight: 0,
    border: 0,
    loss: 0,
    finance: 0,
    signal: "Empty harvest — no sourced unit values. Not a quote or price.",
    docs: ["commercial invoice", "certificate of origin", "packing list", "customs declaration"],
  },
];

export function parseHs(productOrHs: string): string {
  return productOrHs.replace(/\D/g, "").slice(0, 6);
}

export function parseShipmentKg(volume: string): number {
  const text = volume.toLowerCase();
  const tonnes = text.match(/([\d.]+)\s*-?\s*ton/);
  if (tonnes) return Math.round(Number(tonnes[1]) * 1000);
  const head = text.match(/([\d.]+)\s*head/);
  if (head) return Math.round(Number(head[1]) * 250);
  const kg = text.match(/([\d.]+)\s*kg/);
  if (kg) return Math.round(Number(kg[1]));
  return 0;
}

export function defaultLoss(hsCode: string): number {
  const chapter = Number(hsCode.slice(0, 2));
  if (chapter >= 1 && chapter <= 8) return 8;
  if (chapter >= 9 && chapter <= 14) return 3;
  return 1;
}

export function defaultFreight(shipmentKg: number): number {
  return Math.round(shipmentKg * 0.1);
}

export function defaultDocs(hsCode: string): string[] {
  const chapter = Number(hsCode.slice(0, 2));
  const base = ["commercial invoice", "packing list", "proof of origin", "customs declaration"];
  if (chapter >= 1 && chapter <= 24) return [...base, "SPS or health permit"];
  if (chapter === 30) return [...base, "pharmacy / standards permit"];
  return [...base, "product-specific permit"];
}

export function findLane(origin: string, destination: string, productOrHs: string): LaneSeed | undefined {
  const hs = parseHs(productOrHs);
  return REFERENCE_LANES.find(
    (lane) =>
      lane.origin === origin &&
      lane.destination === destination &&
      (lane.product === productOrHs ||
        lane.hsCode === hs ||
        (hs.length > lane.hsCode.length && hs.startsWith(lane.hsCode))),
  );
}
