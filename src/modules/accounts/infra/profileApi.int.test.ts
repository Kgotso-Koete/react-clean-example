// Integration tests (FI) for the adapter to the backend's profile routes
// (plan 3, Step 7): our real `request`, through the browser's network, to the
// module's fake API (main/fakeApi.ts), which answers as the backend does, run
// by MSW's worker inside this test's browser.
//
// Stories:
// - WACC.D2.US.J2.A1: I see my own profile (GET /api/v1/account/profile/).
// - WACC.D2.US.J2.A2: I change it (PATCH, only the fields sent); a wrong
//   password (403) and a value another account has (409) come back as an
//   error at the right field, with the backend's own message.
import { taggedIt } from '@root/tests/taggedIt';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { setupWorker } from 'msw/browser';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { accountsFakeApi } from '../main/fakeApi';
import { ProfileRefused } from '../use-cases/ProfileGateway';
import { profileApi } from './profileApi';

const it = taggedIt('WACC.D2.US.J2.A2');

// The module's fake API, and the CSRF token every write fetches first.
const worker = setupWorker(...csrfFakeApi, ...accountsFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  // Logged in as admin (tony-stark), with the seeded profiles.
  localStorage.clear();
  localStorage.setItem('fake-api:access', JSON.stringify('admin'));
});

describe('profileApi.getMine', () => {
  const it = taggedIt('WACC.D2.US.J2.A1');

  it('gives my profile, in our own names for its fields', async () => {
    expect(await profileApi.getMine()).toEqual({
      id: 'b0000000-0000-0000-0000-000000000001',
      username: 'tony-stark',
      email: 'tony@example.com',
      phoneNumber: '0821000001',
      role: 'super_admin',
      isActive: true,
      createdAt: '2026-12-01T09:00:00Z',
      updatedAt: '2026-12-01T09:00:00Z',
      description: 'Genius, billionaire, philanthropist.',
    });
  });
});

describe('profileApi.updateMine', () => {
  it('sends only the fields given, and gives back the profile as the backend answered', async () => {
    const after = await profileApi.updateMine({
      description: 'I am Iron Man.',
    });

    expect(after.description).toBe('I am Iron Man.');
    expect(after.username).toBe('tony-stark');
    expect((await profileApi.getMine()).description).toBe('I am Iron Man.');
  });

  it('clears the description with null', async () => {
    const after = await profileApi.updateMine({ description: null });

    expect(after.description).toBeNull();
  });

  it("refuses a username another account has (409) at the username field, with the backend's message", async () => {
    await expect(
      profileApi.updateMine({ username: 'peter-parker' }),
    ).rejects.toEqual(
      new ProfileRefused('username', 'Username already exists.'),
    );
  });

  it('refuses a changed email with a wrong password (403) at the password field', async () => {
    await expect(
      profileApi.updateMine({
        email: 'stark@example.com',
        currentPassword: 'not-it',
      }),
    ).rejects.toEqual(
      new ProfileRefused('currentPassword', 'Invalid password.'),
    );
  });

  it('refuses a phone number the backend refuses (400) at the phone number field', async () => {
    await expect(profileApi.updateMine({ phoneNumber: '123' })).rejects.toEqual(
      new ProfileRefused(
        'phoneNumber',
        'PhoneNumber must be a valid South African mobile number.',
      ),
    );
  });
});
