export function computeBaseloadRatio(baseloadKw: number, peakKw: number): number {
  if (peakKw <= 0) return 0;
  return Number((baseloadKw / peakKw).toFixed(3));
}
