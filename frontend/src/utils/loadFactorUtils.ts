export function computeLoadFactorPct(avgKw: number, peakKw: number): number {
  if (peakKw <= 0) return 0;
  return Number(Math.min(100, (avgKw / peakKw) * 100).toFixed(1));
}
