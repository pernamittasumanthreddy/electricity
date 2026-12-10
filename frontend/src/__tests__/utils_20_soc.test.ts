import { describe, expect, it } from 'vitest';
import { clampBatterySoc } from '../utils/batterySocUtils';

describe('batterySocUtils', () => {
  it('clamps BESS SoC to [0, 100]', () => {
    expect(clampBatterySoc(105)).toBe(100);
    expect(clampBatterySoc(-5)).toBe(0);
  });
});
