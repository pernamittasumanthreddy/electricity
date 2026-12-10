import { describe, expect, it } from 'vitest';
import { classifyZScore } from '../utils/anomalySeverityUtils';

describe('anomalySeverityUtils', () => {
  it('classifies z-scores into anomaly levels', () => {
    expect(classifyZScore(3.5)).toBe('critical');
    expect(classifyZScore(1.1)).toBe('normal');
  });
});
