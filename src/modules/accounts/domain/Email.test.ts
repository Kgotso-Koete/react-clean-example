// Unit tests (FU) for the email's rules (plan 3, Step 7), the backend's own
// (fastapi-clean-example, src/app/base/core/common/value_objects/email.py):
// trimmed and lowercased, at most 254 characters, in the usual form.
//
// Story WACC.D2.US.J2.A2: I can change my email; one the backend would refuse
// is refused at the field, before anything is sent.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { emailProblem, normalizeEmail } from './Email';

const it = taggedIt('WACC.D2.US.J2.A2');

describe('normalizeEmail', () => {
  it('trims and lowercases, as the backend stores it', () => {
    expect(normalizeEmail('  Peter.Parker@Example.COM ')).toBe(
      'peter.parker@example.com',
    );
  });
});

describe('emailProblem', () => {
  it('accepts an address in the usual form', () => {
    expect(emailProblem('peter@example.com')).toBeUndefined();
    expect(emailProblem('peter.parker+news@daily-bugle.co.za')).toBeUndefined();
  });

  it('refuses an empty one, or one longer than 254 characters', () => {
    expect(emailProblem('   ')).toBe('accounts.email.length');
    expect(emailProblem(`${'a'.repeat(250)}@x.co`)).toBe(
      'accounts.email.length',
    );
  });

  it('refuses one not in the usual form', () => {
    expect(emailProblem('peter')).toBe('accounts.email.format');
    expect(emailProblem('peter@')).toBe('accounts.email.format');
    expect(emailProblem('peter@example')).toBe('accounts.email.format');
  });
});
