export function isPowerFactorHealthy(pf: number, minPf = 0.9): boolean {
  return pf >= minPf && pf <= 1.0;
}
