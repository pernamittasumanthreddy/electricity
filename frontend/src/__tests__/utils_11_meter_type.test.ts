import { describe, expect, it } from 'vitest';
import { formatMeterType } from '../utils/meterTypeLabels';

describe('meterTypeLabels', () => {
  it('resolves known meter labels', () => {
    expect(formatMeterType('solar')).toBe('Solar Microgrid');
  });
});
