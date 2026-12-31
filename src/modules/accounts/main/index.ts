// The accounts module's declaration (plan 3, Step 7; Decisions 10, 12 and
// 13): everything it gives the app, which its one entry in
// src/main/modules.ts wires in. The frontend's counterpart of the backend's
// Identity (its base), begun here with one's own profile
// (WACC.D2.US.J2.A1, A2); plan 4 grows it with signing up, logging in, the
// password and API keys, and plan 5 with the admin's screens.
//
// Its page sits at /me/profile, clear of upstream's /account/* and
// /profile/* demo pages, so the menu never shows two groups of one name.
import type { ModuleDeclaration } from '@shared/module';
import { accountsFakeApi } from './fakeApi';
import { accountsMessagesEnUS } from './messages';
import { accountsSession } from './session';

export const accounts: ModuleDeclaration = {
  name: 'accounts',
  needs: [],
  routes: [
    {
      path: '/me/profile',
      // The menu item's title is the translation menu.my-profile.
      name: 'my-profile',
      icon: 'user',
      page: () => import('./ProfileRoute'),
    },
    {
      // Changing the password (plan 4, Step 7; WACC.D2.US.J3.A1): in the
      // layout; its menu item's title is the translation menu.my-password.
      path: '/me/password',
      name: 'my-password',
      // One of the layout's icons (src/main/layout/icons.ts).
      icon: 'setting',
      page: () => import('./PasswordRoute'),
    },
    {
      // Signing up (plan 4, Step 4; WACC.D1.VI.J1.A1): outside the layout, in
      // no menu, and open to a visitor who isn't logged in.
      path: '/signup',
      layout: false,
      hideInMenu: true,
      open: true,
      page: () => import('./SignUpRoute'),
    },
    {
      // Logging in (plan 4, Step 5; WACC.D1.VI.J2.A1): the page a logged-out
      // visit is sent to (the session's loginPath), outside the layout, open.
      path: '/login',
      layout: false,
      hideInMenu: true,
      open: true,
      page: () => import('./LogInRoute'),
    },
  ],
  messages: { 'en-US': accountsMessagesEnUS },
  fakeApi: accountsFakeApi,
  // The app's session: the backend's (plan 4, Step 5; P4-AD1).
  session: accountsSession,
};
