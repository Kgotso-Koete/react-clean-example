// One organization's page (plan 6, Step 3).
// - findOrganization: the backend has no route for one organization, so it's
//   found in my list (up to 1000), with my role there (P6-AD3, P6-AD6;
//   WORG.D5.OM.J4.A1). Not in my list is "not found", the same whether it
//   doesn't exist or I'm not in it, a pending invitee included
//   (WORG.D1.US.J2.A1).
// - listMembers: its members, 20 a page, oldest first unless I choose
//   (WORG.D3.OM.J3.A1).
import type { MemberSort } from '../domain/Member';
import type { Organization } from '../domain/Organization';
import type { MembersPage, OrganizationsGateway } from './OrganizationsGateway';
import { Refused } from './Refused';

export const NOT_FOUND = 'organizations.notFound';

export async function findOrganization(
  gateway: Pick<OrganizationsGateway, 'mine'>,
  id: string,
): Promise<Organization> {
  const { organizations } = await gateway.mine({
    limit: 1000,
    offset: 0,
    sortBy: 'name',
    order: 'asc',
  });
  const found = organizations.find((organization) => organization.id === id);
  if (!found) throw new Refused({}, NOT_FOUND);
  return found;
}

export type MembersRequest = {
  page?: number;
  sortBy?: MemberSort;
  order?: 'asc' | 'desc';
};

export function listMembers(
  gateway: Pick<OrganizationsGateway, 'members'>,
  organizationId: string,
  { page = 1, sortBy, order }: MembersRequest,
): Promise<MembersPage> {
  return gateway.members(organizationId, {
    limit: 20,
    offset: (page - 1) * 20,
    sortBy: sortBy ?? 'createdAt',
    order: order ?? 'asc',
  });
}
