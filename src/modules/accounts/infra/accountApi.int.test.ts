// Integration tests (FI) for the adapter to the backend's account routes
// (plan 4): our real `request`, through the browser's network, to the
// module's fake API, which answers as the backend does.
//
// Story WACC.D1.VI.J1.A1: signing up sends the four fields
// (POST /api/v1/account/signup/); a username, email or phone number already
// in use (409) comes back at that field, with the backend's own message.
import { taggedIt } from '@root/tests/taggedIt';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { setupWorker } from 'msw/browser';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { accountsFakeApi } from '../main/fakeApi';
import { Refused } from '../use-cases/Refused';
import { accountApi } from './accountApi';
import { profileApi } from './profileApi';

const it = taggedIt('WACC.D1.VI.J1.A1');

const worker = setupWorker(...csrfFakeApi, ...accountsFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  // Nobody logged in, with the seeded accounts.
  localStorage.clear();
});

const MILES = {
  username: 'miles-morales',
  email: 'miles@example.com',
  phoneNumber: '0821000016',
  password: 'SpiderVerse2024!',
};

describe('accountApi.signUp', () => {
  it('creates the account: the same username a second time is then taken', async () => {
    await accountApi.signUp(MILES);

    await expect(
      accountApi.signUp({
        ...MILES,
        email: 'other@example.com',
        phoneNumber: '0821000017',
      }),
    ).rejects.toEqual(
      new Refused(
        { username: 'Username already exists.' },
        'Username already exists.',
      ),
    );
  });

  it("refuses a seeded person's email (409) at the email field", async () => {
    await expect(
      accountApi.signUp({ ...MILES, email: 'peter@example.com' }),
    ).rejects.toEqual(
      new Refused({ email: 'Email already exists.' }, 'Email already exists.'),
    );
  });
});

// Plan 4, Step 5. Stories WACC.D1.VI.J2.A1 (log in with my username or my
// email; an unknown account and a wrong password get the same 401 message)
// and WACC.D1.US.J1.A1 (log out: DELETE /api/v1/account/logout/, 204).
describe('accountApi.logIn and logOut', () => {
  const it = taggedIt('WACC.D1.VI.J2.A1', 'WACC.D1.US.J1.A1');

  it('logs in by username, then the profile is mine; logs out, then it is nobody', async () => {
    await accountApi.logIn('peter-parker', 'ant.design');
    expect((await profileApi.getMine()).username).toBe('peter-parker');

    await accountApi.logOut();
    await expect(profileApi.getMine()).rejects.toBeTruthy();
  });

  it('logs in by email, in any case', async () => {
    await accountApi.logIn('Tony@Example.COM', 'ant.design');

    expect((await profileApi.getMine()).username).toBe('tony-stark');
  });

  // Plan 4, Step 7. Story WACC.D2.US.J3.A1: a wrong current password (403) is
  // shown at that field; success ends my session.
  it('changes the password, ending the session; a wrong current one is refused at its field', async () => {
    await accountApi.logIn('peter-parker', 'ant.design');

    await expect(
      accountApi.changePassword('not-it', 'WebSlinger2024!'),
    ).rejects.toEqual(
      new Refused(
        { currentPassword: 'Invalid password.' },
        'Invalid password.',
      ),
    );

    await accountApi.changePassword('ant.design', 'WebSlinger2024!');
    await expect(profileApi.getMine()).rejects.toBeTruthy();
    await accountApi.logIn('peter-parker', 'WebSlinger2024!');
    expect((await profileApi.getMine()).username).toBe('peter-parker');
  });

  it('gives a wrong password and an unknown account the same message (401)', async () => {
    const wrong = new Refused({}, 'Invalid username or password.');

    await expect(accountApi.logIn('tony-stark', 'nope')).rejects.toEqual(wrong);
    await expect(accountApi.logIn('nobody-here', 'nope')).rejects.toEqual(
      wrong,
    );
  });
});
