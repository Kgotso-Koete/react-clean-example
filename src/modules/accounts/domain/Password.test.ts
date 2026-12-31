// Unit tests (FU) for a password's rules (plan 4, Step 3): the backend's own,
// as the story gives them: 12 to 128 characters, with a letter, a digit and
// one of !@#$%^&*()_+-=[]{}|;:,.<>?.
//
// Stories:
// - WACC.D1.VI.J1.A1: signing up, the password's rule shows and is checked
//   as I type.
// - WACC.D2.US.J3.A1: changing my password, the new one's rules likewise.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { passwordProblem } from './Password';

const it = taggedIt('WACC.D1.VI.J1.A1', 'WACC.D2.US.J3.A1');

describe('passwordProblem', () => {
  it('accepts 12 to 128 characters with a letter, a digit and a special character', () => {
    expect(passwordProblem('SpideySense2024!')).toBeUndefined();
    expect(passwordProblem(`a1!${'x'.repeat(125)}`)).toBeUndefined();
  });

  it('refuses fewer than 12 characters, or more than 128', () => {
    expect(passwordProblem('Short1!')).toBe('accounts.password.length');
    expect(passwordProblem(`a1!${'x'.repeat(126)}`)).toBe(
      'accounts.password.length',
    );
  });

  it('refuses one without a letter, a digit or a special character', () => {
    expect(passwordProblem('123456789012!')).toBe('accounts.password.letter');
    expect(passwordProblem('abcdefghijkl!')).toBe('accounts.password.digit');
    expect(passwordProblem('abcdefghijk1')).toBe('accounts.password.special');
  });
});
