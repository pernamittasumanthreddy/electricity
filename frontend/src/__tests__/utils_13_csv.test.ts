import { describe, expect, it } from 'vitest';
import { escapeTelemetryCsv } from '../utils/csvExportEnergy';

describe('csvExportEnergy', () => {
  it('quotes strings containing commas', () => {
    expect(escapeTelemetryCsv('MTR,01')).toBe('"MTR,01"');
  });
});
