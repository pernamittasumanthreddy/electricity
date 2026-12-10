import { describe, expect, it } from 'vitest';
import { isVoltageWithinNominal } from '../utils/voltageDropCheck';

describe('voltageDropCheck', () => {
  it('checks 230V +/-5% band', () => {
    expect(isVoltageWithinNominal(232)).toBe(true);
    expect(isVoltageWithinNominal(190)).toBe(false);
  });
});
