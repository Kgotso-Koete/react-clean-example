// The app's modules: the one list (plan 3, Step 5; Decision 10). One line
// adds a module, with its pages, menu items, translations and fake API
// answers; removing the line takes all of them out, without deleting the
// module's folder (WMOD.D1.DV.J1.A2, A3). The order is the menu's order.
//
// The only file that imports a module's main/ (the boundary rule
// module-main-only-from-registry, .dependency-cruiser.cjs).
import { accounts } from '@modules/accounts/main';
import { organizations } from '@modules/organizations/main';
import { users } from '@modules/users/main';
import type { ModuleDeclaration } from '@shared/module';
import { demoPages } from './demoPages';

export const modules: ModuleDeclaration[] = [
  // Not a module: upstream's demo pages, in src/base/pages/, as one entry so
  // DISPLAY_DEMO_PAGES=false can leave them out (Decision 11; demoPages.ts).
  demoPages,
  // One's own account: the profile (plan 3, Step 7); plans 4 and 5 grow it.
  // A module of ours where the backend keeps the same screens' Identity in
  // its base: here src/base/ is upstream's code only (Decision 12).
  accounts,
  // Looking after other people's accounts, for platform admins (plan 5).
  users,
  // Organizations, their members and invitations (plan 6).
  organizations,
];
