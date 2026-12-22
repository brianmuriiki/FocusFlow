import { parseLocalDateInput, toLocalDateKey, getDaysInMonth } from './date';
import { formatDistance, formatDuration, formatWeight, unitToKg, unitToKm } from './units';

describe('date utilities', () => {
  it('parses valid local YYYY-MM-DD dates and rejects invalid calendar dates', () => {
    const valid = parseLocalDateInput('2026-02-28');
    expect(valid).not.toBeNull();
    expect(toLocalDateKey(valid!)).toBe('2026-02-28');
    expect(parseLocalDateInput('2026-02-30')).toBeNull();
    expect(parseLocalDateInput('22-12-2026')).toBeNull();
  });

  it('returns the exact number of days in a month', () => {
    expect(getDaysInMonth(2024, 1)).toHaveLength(29);
    expect(getDaysInMonth(2026, 1)).toHaveLength(28);
  });
});

describe('unit utilities', () => {
  it('round-trips weight and distance conversions', () => {
    expect(unitToKg(220.46226218, 'lb')).toBeCloseTo(100, 5);
    expect(formatWeight(70, 'kg')).toBe('70.0 kg');
    expect(unitToKm(6.213711922, 'mi')).toBeCloseTo(10, 5);
    expect(formatDistance(5, 'km')).toBe('5.0 km');
    expect(formatDuration(95)).toBe('1h 35m');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(25)).toBe('25m');
  });
});
