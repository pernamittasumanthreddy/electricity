import { describe, expect, it } from 'vitest';
import { computeBudgetVariancePct } from '../utils/billEstimateUtils';

describe('billEstimateUtils', () => {
  it('computes budget variance percentage', () => {
    expect(computeBudgetVariancePct(120, 100)).toBe(20);
    expect(computeBudgetVariancePct(50, 0)).toBe(0);
  });
});
