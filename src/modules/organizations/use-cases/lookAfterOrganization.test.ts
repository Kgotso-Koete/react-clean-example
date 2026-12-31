// Unit tests (FU) for looking after an organization and its members (plan 6,
// Step 4): what's offered to my role, and what's sent.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import type { Member } from '../domain/Member';
import type { Organization } from '../domain/Organization';
import {
  invite,
  memberActions,
  organizationActions,
  updateOrganization,
} from './lookAfterOrganization';
import type { OrganizationsGateway } from './OrganizationsGateway';
import { Refused } from './Refused';

const avengers: Organization = {
  id: 'a0000000-0000-4000-8000-000000000001',
  name: 'Avengers',
  description: "Earth's mightiest heroes.",
  role: 'owner',
  memberCount: 3,
  createdAt: '2026-11-01T09:00:00Z',
};
const row = (username: string, role: string, state: string): Member => ({
  membershipId: `m-${username}`,
  username,
  role,
  acceptedAt: state === 'in' ? '2026-12-01T09:00:00Z' : null,
  expiresAt:
    state === 'pending'
      ? '2999-01-01T09:00:00Z'
      : state === 'expired'
        ? '2000-01-01T09:00:00Z'
        : null,
  createdAt: '2026-11-01T09:00:00Z',
});

function aGateway() {
  return {
    update: vi.fn(async () => {}),
    invite: vi.fn(async () => {}),
  } satisfies Pick<OrganizationsGateway, 'update' | 'invite'>;
}

// Stories WORG.D1.OM.J1.A2, A3 and WORG.D2.OM.J2.A1: editing and inviting
// are an admin's, deleting an owner's.
describe('what I may do to the organization', () => {
  const it = taggedIt(
    'WORG.D1.OM.J1.A2',
    'WORG.D1.OM.J1.A3',
    'WORG.D2.OM.J2.A1',
  );

  it('a member nothing; an admin edits and invites; an owner also deletes', () => {
    expect(organizationActions('member')).toEqual([]);
    expect(organizationActions('admin')).toEqual(['edit', 'invite']);
    expect(organizationActions('owner')).toEqual(['edit', 'invite', 'delete']);
  });
});

// Story WORG.D3.OM.J3.A6 (with A2 to A4, and WORG.D2.OM.J2.A2): each row
// offers only what my role allows.
describe('what I may do to a row', () => {
  const it = taggedIt(
    'WORG.D3.OM.J3.A6',
    'WORG.D3.OM.J3.A2',
    'WORG.D3.OM.J3.A3',
    'WORG.D3.OM.J3.A4',
    'WORG.D2.OM.J2.A2',
  );

  it('a member only leaves, on their own row', () => {
    expect(
      memberActions('member', 'peter', row('peter', 'member', 'in')),
    ).toEqual(['leave']);
    expect(
      memberActions('member', 'peter', row('tony', 'owner', 'in')),
    ).toEqual([]);
  });

  it("an admin changes and removes members' and admins', cancels their invitations, and leaves owners' alone", () => {
    expect(memberActions('admin', 'nat', row('peter', 'member', 'in'))).toEqual(
      ['changeRole', 'remove'],
    );
    expect(
      memberActions('admin', 'nat', row('bruce', 'member', 'pending')),
    ).toEqual(['changeRole', 'cancel']);
    expect(memberActions('admin', 'nat', row('tony', 'owner', 'in'))).toEqual(
      [],
    );
    expect(
      memberActions('admin', 'nat', row('carol', 'owner', 'pending')),
    ).toEqual([]);
  });

  it("an owner acts on other owners' rows too; nobody on an expired row", () => {
    expect(memberActions('owner', 'tony', row('steve', 'owner', 'in'))).toEqual(
      ['changeRole', 'remove'],
    );
    expect(
      memberActions('owner', 'tony', row('diana', 'member', 'expired')),
    ).toEqual([]);
  });
});

// Story WORG.D1.OM.J1.A2: only the changed field is sent, by the same rules.
describe('updateOrganization', () => {
  const it = taggedIt('WORG.D1.OM.J1.A2');

  it('sends only what changed, and refuses a broken name', async () => {
    const gateway = aGateway();

    await updateOrganization(gateway, avengers, {
      name: 'Avengers',
      description: 'Assembled.',
    });
    expect(gateway.update).toHaveBeenCalledWith(avengers.id, {
      description: 'Assembled.',
    });

    await expect(
      updateOrganization(gateway, avengers, {
        name: 'Avengers!',
        description: avengers.description,
      }),
    ).rejects.toEqual(new Refused({ name: 'organizations.name.characters' }));
  });
});

// Story WORG.D2.OM.J2.A1: invite an existing user by username, with a role.
describe('invite', () => {
  const it = taggedIt('WORG.D2.OM.J2.A1');

  it('sends the username and role; an empty username is refused at its field', async () => {
    const gateway = aGateway();

    await invite(gateway, avengers.id, {
      username: 'miles-morales',
      role: 'member',
    });
    expect(gateway.invite).toHaveBeenCalledWith(avengers.id, {
      username: 'miles-morales',
      role: 'member',
    });

    await expect(
      invite(gateway, avengers.id, { username: '', role: 'member' }),
    ).rejects.toEqual(
      new Refused({ username: 'organizations.invite.usernameNeeded' }),
    );
  });
});
