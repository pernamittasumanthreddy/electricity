export function computeSolarOffsetPct(solarKwh: number, totalKwh: number): number {
  if (totalKwh <= 0) return 0;
  return Number(Math.min(100, (Math.max(0, solarKwh) / totalKwh) * 100).toFixed(1));
}
