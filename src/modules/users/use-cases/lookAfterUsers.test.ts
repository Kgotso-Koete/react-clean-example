// Unit tests (FU) for creating, correcting and setting a password on an
// account (plan 5, Step 3), with a fake in place of the port.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import type { ManagedUser } from '../domain/ManagedUser';
import { createUser, setPassword, updateUser } from './lookAfterUsers';
import { Refused } from './Refused';
import type { UsersGateway } from './UsersGateway';

function aGateway() {
  return {
    create: vi.fn(async () => {}),
    update: vi.fn(async (_id: string, _changes: object) => bruce),
    setPassword: vi.fn(async () => {}),
  } satisfies Pick<UsersGateway, 'create' | 'update' | 'setPassword'>;
}

const bruce: ManagedUser = {
  id: 'e0000000-0000-4000-8000-000000000015',
  username: 'bruce-wayne',
  email: 'bruce@example.com',
  phoneNumber: '0821000115',
  role: 'user',
  active: true,
  description: null,
  createdAt: '2026-11-15T09:00:00Z',
  updatedAt: '2026-12-15T09:00:00Z',
};

// Story WADM.D2.US.J2.A1: create an account with a username, email, phone
// number, password and role.
describe('createUser', () => {
  const it = taggedIt('WADM.D2.US.J2.A1');

  it('sends the account, without the password typed again', async () => {
    const gateway = aGateway();

    await createUser(gateway, {
      username: 'kamala-khan',
      email: 'kamala@example.com',
      phoneNumber: '0821000117',
      password: 'MsMarvel2024!x',
      passwordAgain: 'MsMarvel2024!x',
      role: 'user',
    });

    expect(gateway.create).toHaveBeenCalledWith({
      username: 'kamala-khan',
      email: 'kamala@example.com',
      phoneNumber: '0821000117',
      password: 'MsMarvel2024!x',
      role: 'user',
    });
  });

  it('refuses two passwords that differ, and sends nothing', async () => {
    const gateway = aGateway();

    await expect(
      createUser(gateway, {
        username: 'kamala-khan',
        email: 'kamala@example.com',
        phoneNumber: '0821000117',
        password: 'MsMarvel2024!x',
        passwordAgain: 'MsMarvel2024!y',
        role: 'user',
      }),
    ).rejects.toEqual(
      new Refused({ passwordAgain: 'users.password.mismatch' }),
    );
    expect(gateway.create).not.toHaveBeenCalled();
  });
});

// Story WADM.D2.US.J2.A2: correct an account's details; only the changed
// fields are sent; "Remove description" sends null.
describe('updateUser', () => {
  const it = taggedIt('WADM.D2.US.J2.A2');

  it('sends only the fields that changed', async () => {
    const gateway = aGateway();

    await updateUser(gateway, bruce, {
      username: 'bruce-wayne',
      email: 'batman@example.com',
      phoneNumber: '0821000115',
      description: 'The night watch.',
    });

    expect(gateway.update).toHaveBeenCalledWith(bruce.id, {
      email: 'batman@example.com',
      description: 'The night watch.',
    });
  });

  it('sends null to remove the description, and nothing when nothing changed', async () => {
    const gateway = aGateway();
    const withOne = { ...bruce, description: 'The night watch.' };

    await updateUser(gateway, withOne, { ...withOne, description: null });
    expect(gateway.update).toHaveBeenCalledWith(bruce.id, {
      description: null,
    });

    gateway.update.mockClear();
    await updateUser(gateway, bruce, { ...bruce });
    expect(gateway.update).not.toHaveBeenCalled();
  });
});

// Story WADM.D2.US.J2.A3: set a new password on an account, typed twice.
describe('setPassword', () => {
  const it = taggedIt('WADM.D2.US.J2.A3');

  it('sends the new password once both match', async () => {
    const gateway = aGateway();

    await setPassword(gateway, bruce.id, {
      password: 'DarkKnight2024!',
      passwordAgain: 'DarkKnight2024!',
    });

    expect(gateway.setPassword).toHaveBeenCalledWith(
      bruce.id,
      'DarkKnight2024!',
    );
  });

  it('refuses two that differ, and sends nothing', async () => {
    const gateway = aGateway();

    await expect(
      setPassword(gateway, bruce.id, {
        password: 'DarkKnight2024!',
        passwordAgain: 'DarkKnight2025!',
      }),
    ).rejects.toEqual(
      new Refused({ passwordAgain: 'users.password.mismatch' }),
    );
    expect(gateway.setPassword).not.toHaveBeenCalled();
  });
});
