import { describe, expect, it } from 'vitest';
import { formatKwh } from '../utils/kwhFormatter';

describe('kwhFormatter', () => {
  it('formats kWh and MWh thresholds', () => {
    expect(formatKwh(450)).toBe('450.0 kWh');
    expect(formatKwh(2500)).toBe('2.50 MWh');
  });
});
