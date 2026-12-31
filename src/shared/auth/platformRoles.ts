// The platform roles (plan 5, Step 1; WADM.D4.DV.J1.A1): the one place the
// app holds the backend's three roles and who manages whom, so no screen
// compares role names itself. Copied from the backend's role hierarchy,
// https://github.com/Kgotso-Koete/fastapi-clean-example/blob/master/src/app/base/core/common/authorization/role_hierarchy.py
// at the commit BACKEND_COMMIT names (WADM.D4.DV.J1.A2): when the backend's
// hierarchy changes, this list is compared with it again.
//
// It lives in src/shared/, like the backend's base/core/common: the accounts
// module asks it who is a platform admin (for upstream's canAdmin rule), and
// the users module asks it which accounts a person may look after. It knows
// nothing of organization roles (WORG.D5.DV.J1.A1).
//
// Deny by default (WADM.D4.DV.J1.A2): a role this list doesn't know, say one
// the backend adds or renames later, manages nobody, is managed by nobody, and
// isn't a platform admin, so it never quietly gets the wrong screens.

export const BACKEND_COMMIT = '43548062e6d63f6623198b7bd5c0796e6858924d';

// Who each role manages, as the backend's hierarchy says: a super admin
// manages admins and users, an admin manages users, a user manages no one,
// and nobody manages a super admin.
const MANAGES: Record<string, readonly string[]> = {
  super_admin: ['admin', 'user'],
  admin: ['user'],
  user: [],
};

// The roles a person with `role` may look after, and give: ['admin', 'user']
// for a super admin, ['user'] for an admin, none for anyone else.
export function rolesManagedBy(role: string | undefined): string[] {
  return role && Object.hasOwn(MANAGES, role) ? [...MANAGES[role]] : [];
}

// Whether a person with role `actor` may look after an account with role
// `target`: edit it, set its password, switch it off and on.
export function canManage(
  actor: string | undefined,
  target: string | undefined,
): boolean {
  return target !== undefined && rolesManagedBy(actor).includes(target);
}

// A platform admin is anyone who manages someone: an admin or a super admin.
export function isPlatformAdmin(role: string | undefined): boolean {
  return rolesManagedBy(role).length > 0;
}
