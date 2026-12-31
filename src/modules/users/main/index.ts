// The users module's declaration (plan 5): what it gives the app. Its one
// page, the accounts table at /users, sits in the layout behind upstream's
// canAdmin rule (src/base/access.ts), which means "a platform admin": the
// accounts session sets it from the platform roles (P5-AD2;
// WADM.D1.US.J1.A2). Anyone else has no menu item, and its address shows the
// 403 in place.
import type { ModuleDeclaration } from '@shared/module';
import { usersFakeApi } from './fakeApi';
import { usersMessagesEnUS } from './messages';

export const users: ModuleDeclaration = {
  name: 'users',
  needs: [],
  routes: [
    {
      path: '/users',
      name: 'users',
      // One of the layout's icons (src/main/layout/icons.ts).
      icon: 'idcard',
      access: 'canAdmin',
      page: () => import('./UsersRoute'),
    },
  ],
  messages: { 'en-US': usersMessagesEnUS },
  fakeApi: usersFakeApi,
};
