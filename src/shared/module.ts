// What a module declares about itself (plan 3, Step 5; Decision 10): its
// name, the modules it needs, its routes (which make its pages and its menu
// items), its translations and its fake API's answers. Each module exports
// one, from its main/; src/main/modules.ts lists them, and src/main/registry.ts
// gathers what they give the app. Here in src/shared/ because every module
// imports it, and a module may import src/shared/ but never src/main/.
import type { HttpHandler } from 'msw';
import type { ComponentType } from 'react';

// One route, in upstream's route shape (config/routes.ts), so the layout
// builds the menu from it as it does from upstream's: `name` is the menu's
// title (the translation `menu.<name>`), `icon` an antd icon's name, `access`
// a rule in src/base/access.ts. A module's page isn't in src/base/pages/, so
// its route carries the page's loader itself (`page`), which Vite loads on
// the page's first visit.
export type ModuleRoute = {
  path: string;
  name?: string;
  icon?: string;
  access?: string;
  hideInMenu?: boolean;
  // A page a visitor may open without logging in, such as signing up
  // (plan 4, Step 4); the shell is handed these at start-up.
  open?: boolean;
  redirect?: string;
  page?: () => Promise<{ default: ComponentType }>;
  routes?: ModuleRoute[];
  // Upstream's own route details (layout, component, …), for the declaration
  // of upstream's demo pages (src/main/demoPages.ts).
  [key: string]: unknown;
};

// A language's translations, id to text, such as 'menu.notes': 'Notes'.
export type Messages = Record<string, string>;

// The app's session, which one module may provide (plan 4, Step 5; P4-AD1):
// who is logged in (in the shape upstream's layout reads, API.CurrentUser),
// logging out, and the login page a logged-out visit is sent to. With no
// module providing one, upstream's fake login stays.
export type SessionPort = {
  currentUser: () => Promise<API.CurrentUser>;
  logOut: () => Promise<void>;
  loginPath: string;
};

export type ModuleDeclaration = {
  // Unique in the list; other modules name it in their `needs`.
  name: string;
  // The modules it can't work without; the app refuses to start without
  // them, naming the missing one (WMOD.D1.DV.J1.A3).
  needs: string[];
  routes: ModuleRoute[];
  // By language, such as 'en-US'; a language a module has no translation in
  // gets its English (src/main/registry.ts, mergeMessages).
  messages: Record<string, Messages>;
  // The fake API's answers for its calls (MSW handlers), used when the fake
  // API runs (src/shared/mocks/enabled.ts).
  fakeApi: HttpHandler[];
  // The app's session, when this module provides it (the accounts module).
  session?: SessionPort;
};
