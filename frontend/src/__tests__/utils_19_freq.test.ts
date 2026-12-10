import { describe, expect, it } from 'vitest';
import { isGridFrequencyStable } from '../utils/gridFrequencyCheck';

describe('gridFrequencyCheck', () => {
  it('checks 50 Hz +/-0.2 Hz band', () => {
    expect(isGridFrequencyStable(50.05)).toBe(true);
    expect(isGridFrequencyStable(49.5)).toBe(false);
  });
});
