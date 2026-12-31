// The port the organizations use cases ask (plan 6): what they need from the
// backend's organization routes, in our own names. The adapter
// (infra/organizationsApi.ts) speaks the backend's; a unit test fakes it.
// Each refusal comes back as Refused.
import type { Member, MemberSort } from '../domain/Member';
import type { Organization, OrganizationSort } from '../domain/Organization';

export type MineQuery = {
  limit: number;
  offset: number;
  sortBy: OrganizationSort;
  order: 'asc' | 'desc';
};

export type MinePage = { organizations: Organization[]; total: number };

export type OrganizationsGateway = {
  // One page of my organizations, with how many there are in all.
  mine(query: MineQuery): Promise<MinePage>;
  // Creates one, with me as its owner; gives its id.
  create(organization: { name: string; description: string }): Promise<string>;
  // One page of an organization's members, invitations included, with how
  // many rows there are and how many accepted members (Step 3).
  members(organizationId: string, query: MembersQuery): Promise<MembersPage>;
  // Step 4. My own username, to find my row (P6-AD8).
  myUsername(): Promise<string>;
  update(
    organizationId: string,
    changes: { name?: string; description?: string },
  ): Promise<void>;
  delete(organizationId: string): Promise<void>;
  invite(
    organizationId: string,
    invitation: { username: string; role: string },
  ): Promise<void>;
  changeRole(
    organizationId: string,
    membershipId: string,
    role: string,
  ): Promise<void>;
  // Removes a member, cancels an invitation, or, on my own row, leaves.
  remove(organizationId: string, membershipId: string): Promise<void>;
  // Step 5. My pending invitations; accepting (an expired one is refused,
  // 410) and declining one.
  invitations(): Promise<Invitation[]>;
  accept(invitation: Invitation): Promise<void>;
  decline(invitation: Invitation): Promise<void>;
};

// An invitation I've been sent (WORG.D2.US.J3.A1): what the organization is,
// the role offered, who invited me, and when it expires.
export type Invitation = {
  membershipId: string;
  organizationId: string;
  organizationName: string;
  organizationDescription: string;
  role: string;
  invitedBy: string | null;
  expiresAt: string;
};

export type MembersQuery = {
  limit: number;
  offset: number;
  sortBy: MemberSort;
  order: 'asc' | 'desc';
};

export type MembersPage = {
  members: Member[];
  total: number;
  memberCount: number;
};
