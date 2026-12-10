export function computeDemandCharge(peakKw: number, ratePerKw = 14.5): number {
  return Number((Math.max(0, peakKw) * ratePerKw).toFixed(2));
}
