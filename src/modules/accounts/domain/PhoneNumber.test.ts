// Unit tests (FU) for a phone number's rule (plan 4, Step 3): a South African
// mobile number, as the story gives it: 0821000016, or 27821000016 with the
// country's code. The backend checks it fully; the form refuses what's
// plainly not one before anything is sent.
//
// Stories:
// - WACC.D1.VI.J1.A1: signing up, the phone number's rule is checked as I go.
// - WACC.D2.US.J2.A2: changing my phone number, likewise.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { phoneNumberProblem } from './PhoneNumber';

const it = taggedIt('WACC.D1.VI.J1.A1', 'WACC.D2.US.J2.A2');

describe('phoneNumberProblem', () => {
  it('accepts ten digits starting with 0, or eleven starting with 27', () => {
    expect(phoneNumberProblem('0821000016')).toBeUndefined();
    expect(phoneNumberProblem('27821000016')).toBeUndefined();
  });

  it('refuses anything else, with one message saying what it looks like', () => {
    for (const wrong of ['123', '082100001', '+27821000016', '0821 000 016']) {
      expect(phoneNumberProblem(wrong)).toBe('accounts.phoneNumber.format');
    }
  });
});
