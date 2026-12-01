import type { OutlookDirection, SeriesPoint } from "./types.ts";

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function directionFromGrowth(rate: number): OutlookDirection {
  if (rate > 0.08) return "rising";
  if (rate < -0.08) return "falling";
  return "stable";
}

export function isoNow(now = new Date()): string {
  return now.toISOString();
}

export function lastReported(series: SeriesPoint[]): SeriesPoint | undefined {
  return [...series].reverse().find((point) => typeof point.value === "number" && Number.isFinite(point.value) && point.value > 0);
}

export function nextPeriod(period: string, freq: "Y" | "M"): string {
  if (freq === "M" && /^\d{6}$/.test(period)) {
    const year = Number(period.slice(0, 4));
    const month = Number(period.slice(4, 6));
    const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
    return `${next.year}${String(next.month).padStart(2, "0")}`;
  }
  const year = Number(period);
  if (Number.isFinite(year) && year > 1900) return String(year + 1);
  return period;
}

export function modelVersionFromId(modelId: string): string {
  const match = modelId.match(/(\d+\.\d+)/);
  return match?.[1] || "";
}
