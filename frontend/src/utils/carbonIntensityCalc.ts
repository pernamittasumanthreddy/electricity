export function computeCo2Kg(kwh: number, gridFactorKgPerKwh = 0.42): number {
  return Number((Math.max(0, kwh) * gridFactorKgPerKwh).toFixed(2));
}
