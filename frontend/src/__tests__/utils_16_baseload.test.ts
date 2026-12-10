import { describe, expect, it } from 'vitest';
import { computeBaseloadRatio } from '../utils/baseloadRatioUtils';

describe('baseloadRatioUtils', () => {
  it('computes baseload ratio safely', () => {
    expect(computeBaseloadRatio(25, 100)).toBe(0.25);
    expect(computeBaseloadRatio(10, 0)).toBe(0);
  });
});
