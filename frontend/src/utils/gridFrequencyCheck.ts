export function isGridFrequencyStable(hz: number, nominalHz = 50): boolean {
  return Math.abs(hz - nominalHz) <= 0.2;
}
