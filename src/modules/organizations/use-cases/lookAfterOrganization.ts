// Looking after an organization and its members (plan 6, Step 4).
// - organizationActions, memberActions: what my role there offers me, from the
//   organization roles (WORG.D3.OM.J3.A6), so the page never offers what the
//   backend will refuse. The backend stays the real guard: whether a change
//   would leave no owner is its answer alone (WORG.D3.OM.J3.A5).
// - updateOrganization: only the changed fields, by the same rules as
//   creating (WORG.D1.OM.J1.A2).
// - invite: an existing user, by username, with a role (WORG.D2.OM.J2.A1).
import { type Member, memberState } from '../domain/Member';
import type { Organization } from '../domain/Organization';
import { descriptionProblem, nameProblem } from '../domain/organizationFields';
import { actsOn, allows } from '../domain/organizationRoles';
import type { OrganizationsGateway } from './OrganizationsGateway';
import { Refused } from './Refused';

export type OrganizationAction = 'edit' | 'invite' | 'delete';

export function organizationActions(
  myRole: string | undefined,
): OrganizationAction[] {
  return (['edit', 'invite', 'delete'] as const).filter((action) =>
    allows(myRole, action),
  );
}

export type MemberAction = 'changeRole' | 'remove' | 'cancel' | 'leave';

// My own row offers leaving; another's, what my role may do to its role: an
// accepted member's role changed or removed, a pending invitation's role
// changed or cancelled (WORG.D2.OM.J2.A2). An expired invitation offers
// nothing: inviting again renews it.
export function memberActions(
  myRole: string | undefined,
  myUsername: string | undefined,
  member: Member,
): MemberAction[] {
  if (member.username === myUsername) return ['leave'];
  if (!actsOn(myRole, member.role)) return [];
  const state = memberState(member);
  if (state === 'accepted') return ['changeRole', 'remove'];
  if (state === 'pending') return ['changeRole', 'cancel'];
  return [];
}

export async function updateOrganization(
  gateway: Pick<OrganizationsGateway, 'update'>,
  organization: Organization,
  form: { name: string; description: string },
): Promise<void> {
  const fields: Record<string, string> = {};
  const name = nameProblem(form.name ?? '');
  if (name) fields.name = name;
  const description = descriptionProblem(form.description ?? '');
  if (description) fields.description = description;
  if (Object.keys(fields).length > 0) throw new Refused(fields);

  const changes: { name?: string; description?: string } = {};
  if (form.name !== organization.name) changes.name = form.name;
  if (form.description !== organization.description) {
    changes.description = form.description;
  }
  if (Object.keys(changes).length > 0) {
    await gateway.update(organization.id, changes);
  }
}

export async function invite(
  gateway: Pick<OrganizationsGateway, 'invite'>,
  organizationId: string,
  form: { username: string; role: string },
): Promise<void> {
  if (!form.username) {
    throw new Refused({ username: 'organizations.invite.usernameNeeded' });
  }
  await gateway.invite(organizationId, form);
}
