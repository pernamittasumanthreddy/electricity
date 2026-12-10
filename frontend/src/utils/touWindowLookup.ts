export function getTouPeriodLabel(hour: number): 'Peak' | 'Shoulder' | 'Off-Peak' {
  if (hour >= 17 && hour <= 21) return 'Peak';
  if (hour >= 7 && hour < 17) return 'Shoulder';
  return 'Off-Peak';
}
