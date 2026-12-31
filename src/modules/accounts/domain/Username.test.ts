// Unit tests (FU) for the username's rules (plan 3, Step 7), the backend's
// own (fastapi-clean-example, src/app/base/core/common/value_objects/
// username.py), checked in the same order, so the form says what the
// backend would.
//
// Story WACC.D2.US.J2.A2: I can change my username; one the backend would
// refuse is refused at the field, before anything is sent.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { usernameProblem } from './Username';

const it = taggedIt('WACC.D2.US.J2.A2');

describe('usernameProblem', () => {
  it('accepts 5 to 20 letters, digits, dots, hyphens and underscores', () => {
    for (const fine of ['peter', 'peter-parker', 'p.p_9x', 'a'.repeat(20)]) {
      expect(usernameProblem(fine)).toBeUndefined();
    }
  });

  it('refuses fewer than 5 characters, or more than 20', () => {
    expect(usernameProblem('pete')).toBe('accounts.username.length');
    expect(usernameProblem('a'.repeat(21))).toBe('accounts.username.length');
  });

  it('refuses any other character, such as a space or an @', () => {
    expect(usernameProblem('peter parker')).toBe(
      'accounts.username.characters',
    );
    expect(usernameProblem('peter@home')).toBe('accounts.username.characters');
  });

  it('refuses a start or an end that is not a letter or a digit', () => {
    expect(usernameProblem('-peter')).toBe('accounts.username.start');
    expect(usernameProblem('peter_')).toBe('accounts.username.end');
  });

  it('refuses two special characters in a row', () => {
    expect(usernameProblem('peter--parker')).toBe(
      'accounts.username.consecutive',
    );
    expect(usernameProblem('peter._parker')).toBe(
      'accounts.username.consecutive',
    );
  });
});
