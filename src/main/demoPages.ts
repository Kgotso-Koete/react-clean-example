// Upstream's demo pages as one entry in the registry (plan 3, Step 6;
// Decision 11), which DISPLAY_DEMO_PAGES=false leaves out at start-up, as a
// removed module is (WMOD.D2.DV.J2.A1). Not a module: it has no layers, and
// its pages stay in src/base/pages/, upstream's, never edited or deleted
// (AGENTS.md Clause 10.1). Its routes are read from upstream's
// config/routes.ts, which isn't edited either.
//
// What always stays, demos or not: the login page (with the /user address,
// which sends on to it) and the not-found pages, for /user/* and for every
// other address. Everything else of upstream's is a demo, its sign-up pages
// and its `/` redirect (to the analysis dashboard) included; with the demos
// left out, `/` leads to the first module's first page instead (homeRoute).
import routes from '@root/config/routes';
import type { ModuleDeclaration, ModuleRoute } from '@shared/module';

// The /user group's routes that aren't demos.
const KEPT_IN_USER = ['/user/login', '/user', '/user/*'];

const isUserGroup = (route: ModuleRoute) => route.path === '/user';
const isNotFound = (route: ModuleRoute) => route.path === '/*';

// Upstream's routes that stay whether the demos are shown or not.
export function alwaysKept(upstream: ModuleRoute[]): ModuleRoute[] {
  return upstream.flatMap((route) => {
    if (isUserGroup(route)) {
      const kept = (route.routes ?? []).filter((inside) =>
        KEPT_IN_USER.includes(inside.path),
      );
      return [{ ...route, routes: kept }];
    }
    return isNotFound(route) ? [route] : [];
  });
}

// Upstream's other routes: the demos. The /user group keeps its own address
// and `layout: false`, holding only its demo pages (sign-up and its result).
function demoRoutes(upstream: ModuleRoute[]): ModuleRoute[] {
  return upstream.flatMap((route) => {
    if (isUserGroup(route)) {
      const demos = (route.routes ?? []).filter(
        (inside) => !KEPT_IN_USER.includes(inside.path),
      );
      return demos.length > 0 ? [{ ...route, routes: demos }] : [];
    }
    return isNotFound(route) ? [] : [route];
  });
}

// The entry in src/main/modules.ts.
export const demoPages: ModuleDeclaration = {
  name: 'demo-pages',
  needs: [],
  routes: demoRoutes(routes as ModuleRoute[]),
  // Upstream's translations are in the app's languages already
  // (src/main/i18n/messages.ts), and its fake API's answers in
  // src/main/mocks/handlers.ts, both kept whether the demos show or not:
  // only the pages leave.
  messages: {},
  fakeApi: [],
};

// DISPLAY_DEMO_PAGES, as the app reads it: 'false' (in any case, with spaces
// around) hides the demo pages; missing, empty or anything else shows them,
// as the app did before the setting existed (AGENTS.md Clause 7.9).
export function demoPagesShown(value: string | undefined): boolean {
  return value?.trim().toLowerCase() !== 'false';
}

// The list as the app uses it: the demo pages' entry left out when they're
// hidden.
export function listed(
  modules: ModuleDeclaration[],
  shown: boolean,
): ModuleDeclaration[] {
  return shown ? modules : modules.filter((module) => module !== demoPages);
}

// Where `/` leads when no listed entry says: to the first page of the first
// module, or, with no module at all, nowhere (the not-found page).
export function homeRoute(registered: ModuleRoute[]): ModuleRoute[] {
  if (registered.some((route) => route.path === '/')) return [];
  const first = firstPage(registered);
  return first ? [{ path: '/', layout: false, redirect: first }] : [];
}

function firstPage(list: ModuleRoute[]): string | undefined {
  for (const route of list) {
    if (route.page) return route.path;
    const inside = firstPage(route.routes ?? []);
    if (inside) return inside;
  }
  return undefined;
}
