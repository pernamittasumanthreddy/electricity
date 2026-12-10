import { describe, expect, it } from 'vitest';
import { isPeakHour } from '../utils/peakHourUtils';

describe('peakHourUtils', () => {
  it('flags 17:00-21:00 as peak hours', () => {
    expect(isPeakHour(19)).toBe(true);
    expect(isPeakHour(3)).toBe(false);
  });
});
