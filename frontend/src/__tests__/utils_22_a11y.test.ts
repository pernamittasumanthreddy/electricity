import { describe, expect, it } from 'vitest';
import { buildMeterSummaryLabel } from '../utils/a11yEnergyLabels';

describe('a11yEnergyLabels', () => {
  it('formats meter summary aria label', () => {
    expect(buildMeterSummaryLabel({ meter_code: 'MTR-1', name: 'Main', capacity_kw: 200 })).toContain('MTR-1');
  });
});
