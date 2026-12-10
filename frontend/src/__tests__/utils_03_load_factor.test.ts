import { describe, expect, it } from 'vitest';
import { computeLoadFactorPct } from '../utils/loadFactorUtils';

describe('loadFactorUtils', () => {
  it('clamps load factor percentage', () => {
    expect(computeLoadFactorPct(50, 100)).toBe(50);
    expect(computeLoadFactorPct(10, 0)).toBe(0);
  });
});
