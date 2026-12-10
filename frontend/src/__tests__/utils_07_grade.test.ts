import { describe, expect, it } from 'vitest';
import { scoreToGrade } from '../utils/efficiencyGradeUtils';

describe('efficiencyGradeUtils', () => {
  it('maps scores to A-F grades', () => {
    expect(scoreToGrade(92)).toBe('A');
    expect(scoreToGrade(55)).toBe('F');
  });
});
