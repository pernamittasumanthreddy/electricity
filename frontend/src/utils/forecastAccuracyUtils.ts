export function isForecastAccurate(mapePct: number, maxMape = 12): boolean {
  return mapePct >= 0 && mapePct <= maxMape;
}
