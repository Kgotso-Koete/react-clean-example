// Which actions a row offers (plan 5, Step 4; WADM.D2.US.J2.A5): only what my
// role may do to that account, as the platform roles say, so the screen
// never offers what the backend will refuse. The backend's 403 stays the real
// guard.
// - Looking after it (edit, password, switching off or on): when my role
//   manages its role (WADM.D2.US.J2.A2 to A4).
// - Admin rights: a super admin's only, given to a user, taken from an admin
//   (WADM.D3.US.J3.A1, A2). A super admin's own role is never offered.
import { canManage } from '@shared/auth/platformRoles';

export type RowAction =
  | 'edit'
  | 'password'
  | 'switchOff'
  | 'switchOn'
  | 'makeAdmin'
  | 'takeAdmin';

export function actionsOn(
  myRole: string | undefined,
  account: { role: string; active: boolean },
): RowAction[] {
  if (!canManage(myRole, account.role)) return [];
  const actions: RowAction[] = [
    'edit',
    'password',
    account.active ? 'switchOff' : 'switchOn',
  ];
  if (myRole === 'super_admin' && account.role === 'user') {
    actions.push('makeAdmin');
  }
  if (myRole === 'super_admin' && account.role === 'admin') {
    actions.push('takeAdmin');
  }
  return actions;
}
