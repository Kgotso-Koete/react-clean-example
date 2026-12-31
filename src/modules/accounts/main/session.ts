// The app's session, as the accounts module provides it (plan 4, Step 5;
// P4-AD1, P4-AD5): who is logged in, read from the backend's own profile
// (GET /api/v1/account/profile/; a 401 means nobody), in the shape upstream's
// layout and access rules read (API.CurrentUser): `name` is the username,
// which the header shows; `access` is 'admin' for the backend's admin and
// super_admin roles, so upstream's canAdmin rule (src/base/access.ts) keeps
// meaning "an administrator". Logging out ends the backend's session.
// Who is an administrator is the platform roles' answer (plan 5, Step 1;
// WADM.D4.DV.J1.A1), never a list of role names kept here.
import { isPlatformAdmin } from '@shared/auth/platformRoles';
import type { SessionPort } from '@shared/module';
import { accountApi } from '../infra/accountApi';
import { profileApi } from '../infra/profileApi';

export const accountsSession: SessionPort = {
  async currentUser() {
    const me = await profileApi.getMine();
    return {
      userid: me.id,
      name: me.username,
      email: me.email,
      phone: me.phoneNumber,
      access: isPlatformAdmin(me.role) ? 'admin' : 'user',
    };
  },
  logOut: () => accountApi.logOut(),
  loginPath: '/login',
};
