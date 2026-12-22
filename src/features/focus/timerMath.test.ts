import { remainingMilliseconds } from './timerMath';

describe('focus timer calculations', () => {
  it('uses persisted timestamps when the app resumes after suspension', () => {
    expect(remainingMilliseconds('running', 60_000, 1_000, 31_000)).toBe(30_000);
  });
  it('does not let time run while paused and clamps at zero', () => {
    expect(remainingMilliseconds('paused', 42_000, null, 50_000)).toBe(42_000);
    expect(remainingMilliseconds('running', 10_000, 1_000, 50_000)).toBe(0);
  });
});
