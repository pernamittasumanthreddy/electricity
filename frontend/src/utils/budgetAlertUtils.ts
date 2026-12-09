export function isBudgetThresholdExceeded(projected: number, limit: number, thresholdPct = 85): boolean {
  if (limit <= 0) return false;
  return (projected / limit) * 100 >= thresholdPct;
}
