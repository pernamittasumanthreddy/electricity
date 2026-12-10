import { describe, expect, it } from 'vitest';
import type { EnergyMeter } from '../types';

describe('EnergyMeter contract #23', () => {
  it('validates meter object contract', () => {
    const m: EnergyMeter = { id: 23, meter_code: 'MTR-23', name: 'Feeder 23', location: 'Zone A', meter_type: 'COMMERCIAL', capacity_kw: 100, is_active: true, record_count: 10 };
    expect(m.is_active).toBe(true);
  });
});
