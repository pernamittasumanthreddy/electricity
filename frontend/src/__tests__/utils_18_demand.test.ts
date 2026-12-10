import { describe, expect, it } from 'vitest';
import { computeDemandCharge } from '../utils/demandChargeCalc';

describe('demandChargeCalc', () => {
  it('calculates demand surcharge', () => {
    expect(computeDemandCharge(10, 14.5)).toBe(145);
  });
});
