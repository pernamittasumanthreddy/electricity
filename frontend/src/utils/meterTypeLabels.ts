export const METER_TYPE_LABELS: Record<string, string> = {
  COMMERCIAL: 'Commercial Facility',
  RESIDENTIAL: 'Residential Feeder',
  INDUSTRIAL: 'Industrial Plant',
  SOLAR: 'Solar Microgrid',
};

export function formatMeterType(raw: string): string {
  return METER_TYPE_LABELS[raw.toUpperCase()] ?? raw;
}
