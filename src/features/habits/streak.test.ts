import { calculateScheduledStreak, calculateDailyStreak } from './streak';

describe('daily habit streaks', () => {
  it('counts consecutive dates through today', () => {
    expect(calculateDailyStreak(['2026-01-03', '2026-01-04', '2026-01-05'], new Date(2026, 0, 5, 12))).toBe(3);
  });
  it('allows an unfinished current day without breaking a streak', () => {
    expect(calculateDailyStreak(['2026-01-04', '2026-01-03'], new Date(2026, 0, 5, 8))).toBe(2);
  });
  it('returns zero when the last completed day is older than yesterday', () => {
    expect(calculateDailyStreak(['2026-01-02'], new Date(2026, 0, 5, 8))).toBe(0);
  });
});

describe('scheduled habit streaks', () => {
  // Mon=1, Wed=3, Fri=5. 2026-01-05 is Monday, 2026-01-07 Wed, 2026-01-09 Fri, 2026-01-12 Mon
  it('counts consecutive scheduled days ignoring off days', () => {
    const result = calculateScheduledStreak(
      ['2026-01-05', '2026-01-07', '2026-01-09'],
      [1, 3, 5],
      new Date(2026, 0, 10, 12)
    );
    expect(result).toEqual({ current: 3, longest: 3 });
  });

  it('keeps active streak when today is scheduled but not yet completed', () => {
    const result = calculateScheduledStreak(
      ['2026-01-05', '2026-01-07', '2026-01-09'],
      [1, 3, 5],
      new Date(2026, 0, 12, 9) // Monday, not yet done
    );
    expect(result).toEqual({ current: 3, longest: 3 });
  });

  it('tracks longest streak across a gap', () => {
    const result = calculateScheduledStreak(
      ['2026-01-05', '2026-01-07', '2026-01-09', '2026-01-16'],
      [1, 3, 5],
      new Date(2026, 0, 16, 18)
    );
    expect(result).toEqual({ current: 1, longest: 3 });
  });
});
