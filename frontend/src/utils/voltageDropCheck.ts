export function isVoltageWithinNominal(volts: number, nominal = 230, tolerancePct = 5): boolean {
  const delta = nominal * (tolerancePct / 100);
  return volts >= nominal - delta && volts <= nominal + delta;
}
