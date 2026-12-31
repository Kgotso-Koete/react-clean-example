// Integration tests (FI) for the organizations adapter (plan 6): the real
// adapter over the real API client, answered by the module's fake API in this
// test's browser, in the backend's shape (/api/v1/organizations/).
import { taggedIt } from '@root/tests/taggedIt';
import { api } from '@shared/mocks/api';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { organizationsFakeApi } from '../main/fakeApi';
import { Refused } from '../use-cases/Refused';
import { organizationsApi } from './organizationsApi';

// The accounts module's fake API answers the profile in the app; this module
// may not import it, so the test answers that one route itself, as the
// backend would for the two fake logins.
const profileStandIn = api.get('/api/v1/account/profile/', () =>
  HttpResponse.json({
    username:
      JSON.parse(localStorage.getItem('fake-api:access') ?? '""') === 'admin'
        ? 'tony-stark'
        : 'peter-parker',
  }),
);

const worker = setupWorker(
  ...csrfFakeApi,
  profileStandIn,
  ...organizationsFakeApi,
);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  // Logged in as user (peter-parker, in four organizations), in the fake API.
  localStorage.clear();
  localStorage.setItem('fake-api:access', JSON.stringify('user'));
});

const BY_NAME = {
  limit: 20,
  offset: 0,
  sortBy: 'name',
  order: 'asc',
} as const;

// Plan 6, Step 2.
describe('my organizations', () => {
  const it = taggedIt('WORG.D1.OM.J1.A1');

  it('gives each with my role and its member count', async () => {
    const page = await organizationsApi.mine(BY_NAME);

    expect(page.total).toBe(4);
    expect(
      page.organizations.map((o) => [o.name, o.role, o.memberCount]),
    ).toEqual([
      ['Avengers', 'member', 3],
      ['Daily Bugle', 'owner', 1],
      ['Defenders', 'member', 4],
      ['X-Men', 'member', 4],
    ]);
  });
});

// Plan 6, Step 4. As admin (tony-stark), the Avengers' owner.
const AVENGERS = 'a0000000-0000-4000-8000-000000000001';
const NATASHA = 'c0000000-0000-4000-8000-000000000011';
const PETER = 'c0000000-0000-4000-8000-000000000012';
const TONY = 'c0000000-0000-4000-8000-000000000001';
const BY_AGE = {
  limit: 20,
  offset: 0,
  sortBy: 'createdAt',
  order: 'asc',
} as const;
const usernames = async () =>
  (await organizationsApi.members(AVENGERS, BY_AGE)).members.map(
    (m) => `${m.username}:${m.role}`,
  );

describe('inviting', () => {
  const it = taggedIt('WORG.D2.OM.J2.A1');

  it('adds a pending row; a member already, or an unknown name, is refused at the username', async () => {
    localStorage.setItem('fake-api:access', JSON.stringify('admin'));

    await organizationsApi.invite(AVENGERS, {
      username: 'miles-morales',
      role: 'member',
    });
    expect(await usernames()).toContain('miles-morales:member');

    await expect(
      organizationsApi.invite(AVENGERS, {
        username: 'peter-parker',
        role: 'member',
      }),
    ).rejects.toEqual(
      new Refused({
        username: 'This user is already a member or has a pending invitation.',
      }),
    );
    await expect(
      organizationsApi.invite(AVENGERS, {
        username: 'nobody-here',
        role: 'member',
      }),
    ).rejects.toEqual(
      new Refused({ username: 'organizations.invite.unknown' }),
    );
  });
});

describe('changing a role, removing, and the last owner', () => {
  const it = taggedIt(
    'WORG.D3.OM.J3.A2',
    'WORG.D3.OM.J3.A3',
    'WORG.D3.OM.J3.A5',
  );

  it("changes natasha's role, removes peter, and refuses to let the last owner leave", async () => {
    localStorage.setItem('fake-api:access', JSON.stringify('admin'));

    await organizationsApi.changeRole(AVENGERS, NATASHA, 'member');
    await organizationsApi.remove(AVENGERS, PETER);
    const after = await usernames();
    expect(after).toContain('natasha-romanoff:member');
    expect(after.some((m) => m.startsWith('peter-parker'))).toBe(false);

    await expect(organizationsApi.remove(AVENGERS, TONY)).rejects.toEqual(
      new Refused({}, 'organizations.lastOwner'),
    );
  });
});

describe('editing and deleting the organization', () => {
  const it = taggedIt('WORG.D1.OM.J1.A2', 'WORG.D1.OM.J1.A3');

  it('changes its description, then deletes it', async () => {
    localStorage.setItem('fake-api:access', JSON.stringify('admin'));

    await organizationsApi.update(AVENGERS, { description: 'Assembled.' });
    const page = await organizationsApi.mine(BY_NAME);
    expect(page.organizations[0].description).toBe('Assembled.');

    await organizationsApi.delete(AVENGERS);
    expect((await organizationsApi.mine(BY_NAME)).total).toBe(0);
  });
});

describe('my username', () => {
  const it = taggedIt('WORG.D5.OM.J4.A1');

  it("is read from the backend's profile, to find my own row", async () => {
    expect(await organizationsApi.myUsername()).toBe('peter-parker');
  });
});

describe('creating an organization', () => {
  const it = taggedIt('WORG.D1.US.J1.A1');

  it('adds it to my organizations, as its owner', async () => {
    const id = await organizationsApi.create({
      name: 'Fantastic Four',
      description: 'A family of explorers.',
    });

    const page = await organizationsApi.mine(BY_NAME);
    expect(page.organizations.find((o) => o.id === id)).toEqual(
      expect.objectContaining({
        name: 'Fantastic Four',
        role: 'owner',
        memberCount: 1,
      }),
    );
  });
});
