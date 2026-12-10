import { describe, expect, it } from 'vitest';
import { isPowerFactorHealthy } from '../utils/powerFactorUtils';

describe('powerFactorUtils', () => {
  it('validates healthy power factor >= 0.9', () => {
    expect(isPowerFactorHealthy(0.95)).toBe(true);
    expect(isPowerFactorHealthy(0.75)).toBe(false);
  });
});
