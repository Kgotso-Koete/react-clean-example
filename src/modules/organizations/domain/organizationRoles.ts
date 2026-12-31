// The organization roles (plan 6, Step 1; P6-AD1; WORG.D5.DV.J1.A1): the one
// place the app holds the backend's three roles, their "at least this role"
// order, and the lowest role each action needs, so no screen compares role
// names itself. Copied from the backend at its commit
// 43548062e6d63f6623198b7bd5c0796e6858924d:
// https://github.com/Kgotso-Koete/fastapi-clean-example/blob/master/src/app/modules/organizations/core/common/authorization/organization_permissions.py
//
// It knows nothing of the platform roles (src/shared/auth/platformRoles.ts):
// the two never reference each other, in the backend or here. Deny by
// default: a role this list doesn't know is allowed nothing.

// Lowest to highest: each role includes the ones before it.
const ORDER = ['member', 'admin', 'owner'] as const;
export type OrganizationRole = (typeof ORDER)[number];

// The lowest role each action needs.
const NEEDS = {
  seeMembers: 'member',
  edit: 'admin',
  invite: 'admin',
  changeRole: 'admin',
  remove: 'admin',
  delete: 'owner',
} as const satisfies Record<string, OrganizationRole>;
export type OrganizationAction = keyof typeof NEEDS;

// A role's rank, or -1 for a role this list doesn't know.
const rank = (role: string | undefined) =>
  ORDER.indexOf(role as OrganizationRole);

export function allows(
  role: string | undefined,
  action: OrganizationAction,
): boolean {
  return rank(role) >= 0 && rank(role) >= rank(NEEDS[action]);
}

// The roles a person with `role` may give (inviting, or changing a role):
// "owner" is an owner's to give.
export function rolesGivenBy(role: string | undefined): OrganizationRole[] {
  if (!allows(role, 'invite')) return [];
  return role === 'owner' ? [...ORDER] : ['member', 'admin'];
}

// Whether a person with `role` may act on (change, remove) a row whose role
// is `target`: only an owner acts on an owner's.
export function actsOn(
  role: string | undefined,
  target: string | undefined,
): boolean {
  if (!allows(role, 'remove') || rank(target) < 0) return false;
  return target !== 'owner' || role === 'owner';
}
