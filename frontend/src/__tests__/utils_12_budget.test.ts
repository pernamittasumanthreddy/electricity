import { describe, expect, it } from 'vitest';
import { isBudgetThresholdExceeded } from '../utils/budgetAlertUtils';

describe('budgetAlertUtils', () => {
  it('detects budget threshold exceedance', () => {
    expect(isBudgetThresholdExceeded(90, 100)).toBe(true);
    expect(isBudgetThresholdExceeded(50, 100)).toBe(false);
  });
});
