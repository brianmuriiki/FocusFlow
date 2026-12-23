import { validatePin } from '@/src/features/security/localAuth';

describe('local app PIN', () => {
  it('accepts exactly six numeric digits', () => {
    expect(validatePin('024681')).toBe(true);
    expect(validatePin('000000')).toBe(true);
  });

  it.each(['', '12345', '1234567', '12a456', ' 12345', '12345 '])('rejects invalid PIN %p', (pin) => {
    expect(validatePin(pin)).toBe(false);
  });
});
