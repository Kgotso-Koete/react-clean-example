// The organizations module's declaration (plan 6; P6-AD2): what it gives the
// app. Its pages sit in the layout, for anyone logged in: what each person may
// do inside an organization depends on their role there, which the backend
// sends with each organization (P6-AD6).
import type { ModuleDeclaration } from '@shared/module';
import { organizationsFakeApi } from './fakeApi';
import { organizationsMessagesEnUS } from './messages';

export const organizations: ModuleDeclaration = {
  name: 'organizations',
  needs: [],
  routes: [
    {
      // My organizations, and creating one (Step 2).
      path: '/organizations',
      name: 'organizations',
      // One of the layout's icons (src/main/layout/icons.ts).
      icon: 'project',
      page: () => import('./OrganizationsRoute'),
    },
    {
      // One organization, and its members (Step 3); reached from my list,
      // not the menu.
      path: '/organizations/:id',
      hideInMenu: true,
      page: () => import('./OrganizationRoute'),
    },
    {
      // My invitations, to accept or decline (Step 5).
      path: '/invitations',
      name: 'invitations',
      icon: 'user-add',
      page: () => import('./InvitationsRoute'),
    },
  ],
  messages: { 'en-US': organizationsMessagesEnUS },
  fakeApi: organizationsFakeApi,
};
