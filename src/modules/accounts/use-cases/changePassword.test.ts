// Unit tests (FU) for changing the password (plan 4, Step 7), with a fake in
// place of the port.
//
// Story WACC.D2.US.J3.A1: the form asks for the current password, the new one
// and the new one again; the two new ones must match, and the new one keep
// the rules, before anything is sent (PUT /api/v1/account/password/).
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import type { AccountGateway } from './AccountGateway';
import { changePassword } from './changePassword';
import { Refused } from './Refused';

const it = taggedIt('WACC.D2.US.J3.A1');

function aGateway() {
  return {
    signUp: vi.fn(async () => {}),
    logIn: vi.fn(async () => {}),
    logOut: vi.fn(async () => {}),
    changePassword: vi.fn(async () => {}),
  } satisfies AccountGateway;
}

describe('changePassword', () => {
  it('sends the current password and the new one', async () => {
    const gateway = aGateway();

    await changePassword(gateway, {
      currentPassword: 'ant.design',
      newPassword: 'WebSlinger2024!',
      newPasswordAgain: 'WebSlinger2024!',
    });

    expect(gateway.changePassword).toHaveBeenCalledWith(
      'ant.design',
      'WebSlinger2024!',
    );
  });

  it('refuses two new passwords that differ, at the second, and sends nothing', async () => {
    const gateway = aGateway();

    await expect(
      changePassword(gateway, {
        currentPassword: 'ant.design',
        newPassword: 'WebSlinger2024!',
        newPasswordAgain: 'WebSlinger2025!',
      }),
    ).rejects.toEqual(
      new Refused({ newPasswordAgain: 'accounts.password.mismatch' }),
    );
    expect(gateway.changePassword).not.toHaveBeenCalled();
  });

  it('refuses a new password that breaks the rules, and an empty current one, at their fields', async () => {
    const gateway = aGateway();

    await expect(
      changePassword(gateway, {
        currentPassword: '',
        newPassword: 'short',
        newPasswordAgain: 'short',
      }),
    ).rejects.toEqual(
      new Refused({
        currentPassword: 'accounts.logIn.passwordNeeded',
        newPassword: 'accounts.password.length',
      }),
    );
    expect(gateway.changePassword).not.toHaveBeenCalled();
  });
});
