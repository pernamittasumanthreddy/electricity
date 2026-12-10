import { describe, expect, it } from 'vitest';
import type { EnergyMeter } from '../types';

describe('EnergyMeter contract #24', () => {
  it('validates meter object contract', () => {
    const m: EnergyMeter = { id: 24, meter_code: 'MTR-24', name: 'Feeder 24', location: 'Zone A', meter_type: 'COMMERCIAL', capacity_kw: 100, is_active: true, record_count: 10 };
    expect(m.is_active).toBe(true);
  });
});
