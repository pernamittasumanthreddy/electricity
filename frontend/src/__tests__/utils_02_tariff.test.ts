import { describe, expect, it } from 'vitest';
import { calculateTieredBill } from '../utils/tariffTierCalc';

describe('tariffTierCalc', () => {
  it('computes tier1 and tier2 split billing', () => {
    expect(calculateTieredBill(100, 0.1, 0.2)).toBe(10);
    expect(calculateTieredBill(400, 0.1, 0.2, 300)).toBe(50);
  });
});
