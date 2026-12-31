// Unit tests (FU) for logging in (plan 4, Step 5), with a fake in place of the
// port.
//
// Story WACC.D1.VI.J2.A1: one field takes my username or my email; a field
// left empty is refused at that field, and nothing is sent.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import type { AccountGateway } from './AccountGateway';
import { logIn } from './logIn';
import { Refused } from './Refused';

const it = taggedIt('WACC.D1.VI.J2.A1');

function aGateway() {
  return {
    signUp: vi.fn(async () => {}),
    logIn: vi.fn(async () => {}),
    logOut: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
  } satisfies AccountGateway;
}

describe('logIn', () => {
  it('sends my username or email, trimmed, with my password as typed', async () => {
    const gateway = aGateway();

    await logIn(gateway, {
      identifier: '  Tony@Example.com ',
      password: ' ant.design ',
    });

    expect(gateway.logIn).toHaveBeenCalledWith(
      'Tony@Example.com',
      ' ant.design ',
    );
  });

  it('refuses an empty field at that field, and sends nothing', async () => {
    const gateway = aGateway();

    await expect(
      logIn(gateway, { identifier: '  ', password: '' }),
    ).rejects.toEqual(
      new Refused({
        identifier: 'accounts.logIn.identifierNeeded',
        password: 'accounts.logIn.passwordNeeded',
      }),
    );
    expect(gateway.logIn).not.toHaveBeenCalled();
  });
});
