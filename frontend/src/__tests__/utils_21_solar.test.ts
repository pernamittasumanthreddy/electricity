import { describe, expect, it } from 'vitest';
import { computeSolarOffsetPct } from '../utils/solarOffsetCalc';

describe('solarOffsetCalc', () => {
  it('computes solar offset percentage', () => {
    expect(computeSolarOffsetPct(40, 100)).toBe(40);
    expect(computeSolarOffsetPct(20, 0)).toBe(0);
  });
});
