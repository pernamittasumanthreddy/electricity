import { describe, expect, it } from 'vitest';
import { getTouPeriodLabel } from '../utils/touWindowLookup';

describe('touWindowLookup', () => {
  it('classifies Peak, Shoulder, and Off-Peak hours', () => {
    expect(getTouPeriodLabel(19)).toBe('Peak');
    expect(getTouPeriodLabel(12)).toBe('Shoulder');
    expect(getTouPeriodLabel(2)).toBe('Off-Peak');
  });
});
