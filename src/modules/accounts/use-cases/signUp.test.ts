// Unit tests (FU) for signing up (plan 4, Step 4), with a fake in place of
// the port the use case declares (AccountGateway): what's checked is what it
// asks of it, and what it refuses before asking.
//
// Story WACC.D1.VI.J1.A1: the form asks for a username, email, phone number
// and password; each is checked against its rule as I go, and nothing is
// sent while one is broken.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import type { AccountGateway } from './AccountGateway';
import { Refused } from './Refused';
import { signUp } from './signUp';

const it = taggedIt('WACC.D1.VI.J1.A1');

// A fake port: records what it's asked.
function aGateway() {
  return {
    signUp: vi.fn(async () => {}),
    logIn: vi.fn(async () => {}),
    logOut: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
  } satisfies AccountGateway;
}

const MILES = {
  username: 'miles-morales',
  email: ' Miles@Example.com ',
  phoneNumber: '0821000016',
  password: 'SpiderVerse2024!',
};

describe('signUp', () => {
  it('sends the four fields when every rule holds, the email trimmed and lowercased', async () => {
    const gateway = aGateway();

    await signUp(gateway, MILES);

    expect(gateway.signUp).toHaveBeenCalledWith({
      username: 'miles-morales',
      email: 'miles@example.com',
      phoneNumber: '0821000016',
      password: 'SpiderVerse2024!',
    });
  });

  it('refuses every broken rule at its field at once, and sends nothing', async () => {
    const gateway = aGateway();

    await expect(
      signUp(gateway, {
        username: 'mm',
        email: 'miles',
        phoneNumber: '123',
        password: 'short',
      }),
    ).rejects.toEqual(
      new Refused({
        username: 'accounts.username.length',
        email: 'accounts.email.format',
        phoneNumber: 'accounts.phoneNumber.format',
        password: 'accounts.password.length',
      }),
    );
    expect(gateway.signUp).not.toHaveBeenCalled();
  });
});
