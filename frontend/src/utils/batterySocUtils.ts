export function clampBatterySoc(socPct: number): number {
  return Math.min(100, Math.max(0, Number(socPct.toFixed(1))));
}
