export function calculateTieredBill(kwh: number, tier1Rate: number, tier2Rate: number, tier1Cap = 300): number {
  const clean = Math.max(0, kwh);
  if (clean <= tier1Cap) return Number((clean * tier1Rate).toFixed(2));
  return Number((tier1Cap * tier1Rate + (clean - tier1Cap) * tier2Rate).toFixed(2));
}
