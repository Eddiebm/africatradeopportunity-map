/**
 * Dated last-good public preview rows. Captured from comtradeapi.un.org on
 * 2026-12-02. Never invent extra years or partners. 2020 returned no row.
 */

export type SnapshotAnnualRow = {
  period: string;
  primaryValue: number;
  netWgt: number;
  cmdDesc: string;
  isReported: boolean;
};

export type ComtradeLastGoodSnapshot = {
  key: string;
  country: string;
  hs: string;
  reporterCode: string;
  asOf: string;
  sourceHost: "comtradeapi.un.org";
  product: string;
  annual: SnapshotAnnualRow[];
};

export const GHANA_TOMATO_COMTRADE_SNAPSHOT: ComtradeLastGoodSnapshot = {
  key: "Ghana:0702",
  country: "Ghana",
  hs: "0702",
  reporterCode: "288",
  asOf: "2026-12-02",
  sourceHost: "comtradeapi.un.org",
  product: "Tomatoes; fresh or chilled",
  annual: [
    { period: "2021", primaryValue: 291952.375, netWgt: 5722368.464, cmdDesc: "Tomatoes; fresh or chilled", isReported: false },
    { period: "2022", primaryValue: 192148.677, netWgt: 4762260.663, cmdDesc: "Tomatoes; fresh or chilled", isReported: false },
    { period: "2023", primaryValue: 171026.163, netWgt: 3254556.05, cmdDesc: "Tomatoes; fresh or chilled", isReported: false },
    { period: "2024", primaryValue: 236140.719, netWgt: 5138707.759, cmdDesc: "Tomatoes; fresh or chilled", isReported: false },
    { period: "2025", primaryValue: 207859.557, netWgt: 3437241.407, cmdDesc: "Tomatoes; fresh or chilled", isReported: false },
  ],
};

const SNAPSHOTS: Record<string, ComtradeLastGoodSnapshot> = {
  [GHANA_TOMATO_COMTRADE_SNAPSHOT.key]: GHANA_TOMATO_COMTRADE_SNAPSHOT,
};

export function snapshotKey(country: string, hs: string): string {
  return `${country}:${hs}`;
}

export function lastGoodSnapshot(country: string, hs: string): ComtradeLastGoodSnapshot | null {
  return SNAPSHOTS[snapshotKey(country, hs)] || null;
}
