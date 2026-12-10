export function isPeakHour(hour24: number, startHour = 17, endHour = 21): boolean {
  return hour24 >= startHour && hour24 <= endHour;
}
