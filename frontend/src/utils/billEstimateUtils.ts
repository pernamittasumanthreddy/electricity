export function computeBudgetVariancePct(estimatedBill: number, budgetLimit: number): number {
  if (budgetLimit <= 0) return 0;
  return Number((((estimatedBill - budgetLimit) / budgetLimit) * 100).toFixed(1));
}
