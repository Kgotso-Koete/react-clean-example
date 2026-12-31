// Unit tests (FU) for one organization's page (plan 6, Step 3), with a fake in
// place of the port.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import type { Organization } from '../domain/Organization';
import type { OrganizationsGateway } from './OrganizationsGateway';
import { findOrganization, listMembers } from './oneOrganization';
import { Refused } from './Refused';

const avengers: Organization = {
  id: 'a0000000-0000-4000-8000-000000000001',
  name: 'Avengers',
  description: "Earth's mightiest heroes.",
  role: 'member',
  memberCount: 3,
  createdAt: '2026-11-01T09:00:00Z',
};

function aGateway() {
  return {
    mine: vi.fn(async () => ({ organizations: [avengers], total: 1 })),
    members: vi.fn(async () => ({ members: [], total: 0, memberCount: 0 })),
  } satisfies Pick<OrganizationsGateway, 'mine' | 'members'>;
}

// Stories WORG.D5.OM.J4.A1 and WORG.D1.US.J2.A1: the organization, with my
// role, comes from my list; one not in it is "not found", whether it doesn't
// exist or I'm not in it.
describe('findOrganization', () => {
  const it = taggedIt('WORG.D5.OM.J4.A1', 'WORG.D1.US.J2.A1');

  it('finds it, with my role, in my list', async () => {
    const gateway = aGateway();

    expect(await findOrganization(gateway, avengers.id)).toEqual(avengers);
    expect(gateway.mine).toHaveBeenCalledWith({
      limit: 1000,
      offset: 0,
      sortBy: 'name',
      order: 'asc',
    });
  });

  it('is not found when it is not in my list', async () => {
    await expect(
      findOrganization(aGateway(), 'a0000000-0000-4000-8000-000000000005'),
    ).rejects.toEqual(new Refused({}, 'organizations.notFound'));
  });
});

// Story WORG.D3.OM.J3.A1: the members, 20 a page, oldest first by default,
// sortable by role.
describe('listMembers', () => {
  const it = taggedIt('WORG.D3.OM.J3.A1');

  it('asks for the first 20, oldest first, by default', async () => {
    const gateway = aGateway();

    await listMembers(gateway, avengers.id, {});
    expect(gateway.members).toHaveBeenCalledWith(avengers.id, {
      limit: 20,
      offset: 0,
      sortBy: 'createdAt',
      order: 'asc',
    });

    await listMembers(gateway, avengers.id, {
      page: 2,
      sortBy: 'role',
      order: 'desc',
    });
    expect(gateway.members).toHaveBeenLastCalledWith(avengers.id, {
      limit: 20,
      offset: 20,
      sortBy: 'role',
      order: 'desc',
    });
  });
});
