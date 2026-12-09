import type { EnergyMeter } from '../types';

export function buildMeterSummaryLabel(meter: Pick<EnergyMeter, 'meter_code' | 'name' | 'capacity_kw'>): string {
  return `${meter.meter_code} - ${meter.name} (${meter.capacity_kw} kW capacity)`;
}
