// The organizations adapter (plan 6): the OrganizationsGateway port over the
// backend's organization routes (plan 6's Research), through the one API
// client, which adds the CSRF token to every write. It turns the backend's
// names into ours (member_count → memberCount), and every refusal into
// Refused: 404 "this organization no longer exists, or isn't mine to see",
// 403 "not allowed", anything else through the shared reader.
import { readableError } from '@shared/errors';
import { request } from '@shared/request';
import type { Member } from '../domain/Member';
import type { Organization, OrganizationSort } from '../domain/Organization';
import type { OrganizationsGateway } from '../use-cases/OrganizationsGateway';
import { Refused } from '../use-cases/Refused';

export const ORGANIZATIONS = '/api/v1/organizations/';

type OrganizationJson = {
  id: string;
  name: string;
  description: string;
  role: string;
  member_count: number;
  created_at: string;
};

const toOrganization = (json: OrganizationJson): Organization => ({
  id: json.id,
  name: json.name,
  description: json.description,
  role: json.role,
  memberCount: json.member_count,
  createdAt: json.created_at,
});

type MemberJson = {
  membership_id: string;
  username: string;
  role: string;
  accepted_at: string | null;
  expires_at: string | null;
  created_at: string;
};

const toMember = (json: MemberJson): Member => ({
  membershipId: json.membership_id,
  username: json.username,
  role: json.role,
  acceptedAt: json.accepted_at,
  expiresAt: json.expires_at,
  createdAt: json.created_at,
});

const SORTING_FIELD: Record<OrganizationSort, string> = {
  createdAt: 'created_at',
  name: 'name',
};

// Any refusal, as the use cases expect it.
export function refusal(error: unknown): Refused {
  const status = (error as { response?: { status?: number } })?.response
    ?.status;
  const readable = readableError(error);
  if (status === 403) return new Refused({}, 'organizations.notAllowed');
  // The last owner can't be removed, demoted or leave (WORG.D3.OM.J3.A5).
  if (status === 409 && /last owner/.test(readable.message)) {
    return new Refused({}, 'organizations.lastOwner');
  }
  if (status === 404 || status === 409 || status === 410) {
    return new Refused({}, readable.message);
  }
  return new Refused(readable.fields, readable.message);
}

// A call, its refusal turned into Refused.
export async function call<T>(
  url: string,
  options: { method?: string; data?: object; params?: object } = {},
): Promise<T> {
  try {
    return await request<T>(url, { ...options, skipErrorHandler: true });
  } catch (error) {
    throw refusal(error);
  }
}

export const organizationsApi: OrganizationsGateway = {
  async mine({ limit, offset, sortBy, order }) {
    const page = await call<{
      organizations: OrganizationJson[];
      total: number;
    }>(ORGANIZATIONS, {
      params: {
        limit,
        offset,
        sorting_field: SORTING_FIELD[sortBy],
        sorting_order: order,
      },
    });
    return {
      organizations: page.organizations.map(toOrganization),
      total: page.total,
    };
  },

  // GET /api/v1/organizations/{id}/members/: its rows, invitations included.
  async members(organizationId, { limit, offset, sortBy, order }) {
    const page = await call<{
      members: MemberJson[];
      total: number;
      member_count: number;
    }>(`${ORGANIZATIONS}${organizationId}/members/`, {
      params: {
        limit,
        offset,
        sorting_field: sortBy === 'role' ? 'role' : 'created_at',
        sorting_order: order,
      },
    });
    return {
      members: page.members.map(toMember),
      total: page.total,
      memberCount: page.member_count,
    };
  },

  // Step 4. My username, from the backend's answer about me.
  async myUsername() {
    const me = await call<{ username: string }>('/api/v1/account/profile/');
    return me.username;
  },

  // PATCH /api/v1/organizations/{id}/: 200.
  async update(organizationId, changes) {
    await call(`${ORGANIZATIONS}${organizationId}/`, {
      method: 'PATCH',
      data: changes,
    });
  },

  // DELETE /api/v1/organizations/{id}/: 204, with every membership.
  async delete(organizationId) {
    await call(`${ORGANIZATIONS}${organizationId}/`, { method: 'DELETE' });
  },

  // POST /api/v1/organizations/{id}/members/: 201. Someone already in or
  // invited (409), and an unknown or switched-off username (404, the same
  // answer for both), are shown at the username field.
  async invite(organizationId, invitation) {
    try {
      await request(`${ORGANIZATIONS}${organizationId}/members/`, {
        method: 'POST',
        data: invitation,
        skipErrorHandler: true,
      });
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      if (status === 409) {
        throw new Refused({ username: readableError(error).message });
      }
      if (status === 404 && /username/.test(readableError(error).message)) {
        throw new Refused({ username: 'organizations.invite.unknown' });
      }
      throw refusal(error);
    }
  },

  // PATCH /api/v1/organizations/{id}/members/{membership_id}/: 204.
  async changeRole(organizationId, membershipId, role) {
    await call(`${ORGANIZATIONS}${organizationId}/members/${membershipId}/`, {
      method: 'PATCH',
      data: { role },
    });
  },

  // DELETE /api/v1/organizations/{id}/members/{membership_id}/: 204.
  async remove(organizationId, membershipId) {
    await call(`${ORGANIZATIONS}${organizationId}/members/${membershipId}/`, {
      method: 'DELETE',
    });
  },

  // Step 5. GET /api/v1/organizations/invitations/: pending, unexpired;
  // up to 100, newest first (a person rarely has more).
  async invitations() {
    const page = await call<{
      invitations: Array<{
        membership_id: string;
        organization_id: string;
        organization_name: string;
        organization_description: string;
        role: string;
        invited_by_username: string | null;
        expires_at: string;
      }>;
    }>(`${ORGANIZATIONS}invitations/`, {
      params: { limit: 100, offset: 0, sorting_order: 'desc' },
    });
    return page.invitations.map((json) => ({
      membershipId: json.membership_id,
      organizationId: json.organization_id,
      organizationName: json.organization_name,
      organizationDescription: json.organization_description,
      role: json.role,
      invitedBy: json.invited_by_username,
      expiresAt: json.expires_at,
    }));
  },

  // POST …/{id}/members/{membership_id}/accept/ and …/decline/: 204.
  async accept({ organizationId, membershipId }) {
    await call(
      `${ORGANIZATIONS}${organizationId}/members/${membershipId}/accept/`,
      { method: 'POST' },
    );
  },
  async decline({ organizationId, membershipId }) {
    await call(
      `${ORGANIZATIONS}${organizationId}/members/${membershipId}/decline/`,
      { method: 'POST' },
    );
  },

  // POST /api/v1/organizations/: 201, the new organization.
  async create(organization) {
    const created = await call<{ id: string }>(ORGANIZATIONS, {
      method: 'POST',
      data: organization,
    });
    return created.id;
  },
};
