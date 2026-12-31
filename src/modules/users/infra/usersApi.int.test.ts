// Integration tests (FI) for the users adapter (plan 5, Step 2): the real
// adapter over the real API client, answered by the module's fake API in this
// test's browser, in the backend's shape (GET /api/v1/users/).
//
// Story WADM.D1.US.J1.A1: the accounts, a page at a time, with the total.
// Story WADM.D4.US.J4.A1: my own role comes only from the backend.
import { taggedIt } from '@root/tests/taggedIt';
import { api } from '@shared/mocks/api';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { usersFakeApi } from '../main/fakeApi';
import { Refused } from '../use-cases/Refused';
import { usersApi } from './usersApi';

// bruce-wayne, a user, in the fake API's seed (its fixed id).
const BRUCE = 'e0000000-0000-4000-8000-000000000015';

// The accounts module's fake API answers the profile in the app; this module
// may not import it, so the test answers that one route itself, as the
// backend would for the two fake logins.
const profileStandIn = api.get('/api/v1/account/profile/', () =>
  HttpResponse.json({
    role:
      JSON.parse(localStorage.getItem('fake-api:access') ?? '""') === 'admin'
        ? 'super_admin'
        : 'user',
  }),
);

const worker = setupWorker(...csrfFakeApi, profileStandIn, ...usersFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  // Logged in as admin (tony-stark, a super admin, in the fake API).
  localStorage.clear();
  localStorage.setItem('fake-api:access', JSON.stringify('admin'));
});

describe('the users adapter', () => {
  const it = taggedIt('WADM.D1.US.J1.A1');

  it('gives a page of accounts, sorted as asked, with the total', async () => {
    const page = await usersApi.list({
      limit: 3,
      offset: 0,
      sortBy: 'username',
      order: 'asc',
    });

    expect(page.total).toBe(16);
    expect(page.users.map((user) => user.username)).toEqual([
      'bruce-wayne',
      'charles-xavier',
      'danny-rand',
    ]);
    expect(page.users[0]).toEqual(
      expect.objectContaining({
        email: 'bruce@example.com',
        phoneNumber: '0821000115',
        role: 'user',
        active: true,
      }),
    );
  });

  it('is refused (403) to someone who manages no one', async () => {
    localStorage.setItem('fake-api:access', JSON.stringify('user'));

    await expect(
      usersApi.list({
        limit: 20,
        offset: 0,
        sortBy: 'updatedAt',
        order: 'desc',
      }),
    ).rejects.toBeTruthy();
  });
});

// Plan 5, Step 3.
describe('creating an account', () => {
  const it = taggedIt('WADM.D2.US.J2.A1');

  it('adds it; a username in use (409) is refused at its field', async () => {
    const account = {
      username: 'kamala-khan',
      email: 'kamala@example.com',
      phoneNumber: '0821000117',
      password: 'MsMarvel2024!x',
      role: 'user',
    };

    await usersApi.create(account);
    const page = await usersApi.list({
      limit: 1,
      offset: 0,
      sortBy: 'createdAt',
      order: 'desc',
    });
    expect(page.users[0].username).toBe('kamala-khan');

    await expect(
      usersApi.create({ ...account, email: 'kamala2@example.com' }),
    ).rejects.toEqual(
      new Refused(
        { username: 'Username already exists.' },
        'Username already exists.',
      ),
    );
  });
});

describe('correcting an account', () => {
  const it = taggedIt('WADM.D2.US.J2.A2');

  it('gives the account as the backend now has it; a vanished one (404) says so', async () => {
    const changed = await usersApi.update(BRUCE, {
      description: 'The night watch.',
    });
    expect(changed).toEqual(
      expect.objectContaining({
        username: 'bruce-wayne',
        description: 'The night watch.',
      }),
    );

    await expect(
      usersApi.update('e0000000-0000-4000-8000-000000000099', {
        description: 'Gone.',
      }),
    ).rejects.toEqual(new Refused({}, 'users.gone'));
  });
});

describe('setting a password', () => {
  const it = taggedIt('WADM.D2.US.J2.A3');

  it('is accepted (204)', async () => {
    await expect(
      usersApi.setPassword(BRUCE, 'DarkKnight2024!'),
    ).resolves.toBeUndefined();
  });
});

// Plan 5, Step 4.
async function bruce() {
  const page = await usersApi.list({
    limit: 1,
    offset: 0,
    sortBy: 'username',
    order: 'asc',
  });
  return page.users[0];
}

describe('switching an account off and on', () => {
  const it = taggedIt('WADM.D2.US.J2.A4');

  it("changes the account's state", async () => {
    await usersApi.setActive(BRUCE, false);
    expect((await bruce()).active).toBe(false);

    await usersApi.setActive(BRUCE, true);
    expect((await bruce()).active).toBe(true);
  });

  it("is refused (403) to someone whose role doesn't manage the account", async () => {
    localStorage.setItem('fake-api:access', JSON.stringify('user'));

    await expect(usersApi.setActive(BRUCE, false)).rejects.toEqual(
      new Refused({}, 'users.notAllowed'),
    );
  });
});

describe('admin rights', () => {
  const it = taggedIt('WADM.D3.US.J3.A1', 'WADM.D3.US.J3.A2');

  it("gives and takes them, and the account's role follows", async () => {
    await usersApi.setAdmin(BRUCE, true);
    expect((await bruce()).role).toBe('admin');

    await usersApi.setAdmin(BRUCE, false);
    expect((await bruce()).role).toBe('user');
  });
});

describe('my own role', () => {
  const it = taggedIt('WADM.D4.US.J4.A1');

  it("is read from the backend's profile", async () => {
    expect(await usersApi.myRole()).toBe('super_admin');
  });
});
