import { describe, expect, it } from 'vitest';
import { computeCo2Kg } from '../utils/carbonIntensityCalc';

describe('carbonIntensityCalc', () => {
  it('computes CO2e kg cleanly', () => {
    expect(computeCo2Kg(100, 0.42)).toBe(42);
  });
});
