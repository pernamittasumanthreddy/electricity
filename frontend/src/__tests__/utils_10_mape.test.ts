import { describe, expect, it } from 'vitest';
import { isForecastAccurate } from '../utils/forecastAccuracyUtils';

describe('forecastAccuracyUtils', () => {
  it('checks MAPE tolerance threshold', () => {
    expect(isForecastAccurate(8.5)).toBe(true);
    expect(isForecastAccurate(25.0)).toBe(false);
  });
});
