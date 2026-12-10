export type AnomalyLevel = 'normal' | 'elevated' | 'critical';

export function classifyZScore(zScore: number): AnomalyLevel {
  const abs = Math.abs(zScore);
  if (abs >= 3.0) return 'critical';
  if (abs >= 2.0) return 'elevated';
  return 'normal';
}
