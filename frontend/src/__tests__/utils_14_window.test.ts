import { describe, expect, it } from 'vitest';
import { TELEMETRY_WINDOW_LABELS } from '../utils/dateRangeEnergy';

describe('dateRangeEnergy', () => {
  it('provides human-readable window labels', () => {
    expect(TELEMETRY_WINDOW_LABELS['24h']).toBe('Last 24 Hours');
  });
});
