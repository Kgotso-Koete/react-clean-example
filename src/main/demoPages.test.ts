// Unit tests (FU) for upstream's demo pages as one entry in the registry,
// which DISPLAY_DEMO_PAGES leaves out (plan 3, Step 6; Decision 11), against
// upstream's real route list, config/routes.ts, which is never edited.
//
// Story WMOD.D2.DV.J2.A1: with the setting off, the demo pages leave the menu
// and their addresses show the not-found page; the login page, the layout and
// the developer's modules keep working; with the setting missing, the app
// behaves as today; nothing is deleted.
import routes from '@root/config/routes';
import { taggedIt } from '@root/tests/taggedIt';
import type { ModuleDeclaration } from '@shared/module';
import { matchRoutes } from 'react-router';
import { describe, expect } from 'vitest';
import {
  alwaysKept,
  demoPages,
  demoPagesShown,
  homeRoute,
  listed,
} from './demoPages';
import { register } from './registry';

const it = taggedIt('WMOD.D2.DV.J2.A1');

type AnyRoute = { path?: string; routes?: AnyRoute[] };

// Every address in a list of routes, at any depth.
function addresses(list: AnyRoute[]): string[] {
  return list.flatMap((route) => [
    ...(route.path ? [route.path] : []),
    ...addresses(route.routes ?? []),
  ]);
}

// A made-up module of the developer's, with one page.
const notesPage = async () => ({ default: () => null });
const notes: ModuleDeclaration = {
  name: 'notes',
  needs: [],
  routes: [{ path: '/notes', name: 'notes', page: notesPage }],
  messages: {},
  fakeApi: [],
};

// The routes the app would have: those always kept, then the listed modules',
// as src/main/index.tsx puts them together.
function appRoutes(modules: ModuleDeclaration[]) {
  const registered = register(modules);
  return [
    ...alwaysKept(routes),
    ...homeRoute(registered.routes),
    ...registered.routes,
  ];
}

// React Router reads a route's routes as its `children` (fromConfig gives it
// both); enough of that to ask which route an address meets.
type Matchable = { path?: string; children?: Matchable[] };
function matchable(list: AnyRoute[]): Matchable[] {
  return list.map((route) => ({
    path: route.path,
    children: route.routes ? matchable(route.routes) : undefined,
  }));
}

// The deepest route an address meets, as the router would show it.
function routeFor(list: AnyRoute[], address: string) {
  return matchRoutes(matchable(list), address)?.at(-1)?.route.path;
}

describe('the demo pages', () => {
  it('keep the login page, its /user redirect and the not-found pages out of the demos', () => {
    expect(addresses(alwaysKept(routes))).toEqual([
      '/user',
      '/user/login',
      '/user',
      '/user/*',
      '/*',
    ]);
  });

  it("are every other route of upstream's, the sign-up pages and the / redirect included", () => {
    const demos = addresses(demoPages.routes);

    expect(demos).toContain('/welcome');
    expect(demos).toContain('/dashboard/analysis');
    expect(demos).toContain('/user/register');
    expect(demos).toContain('/');
    expect(demos).not.toContain('/user/login');
    expect(demos).not.toContain('/*');
  });

  it("lose nothing and add nothing: together they are upstream's routes", () => {
    const together = [
      ...addresses(alwaysKept(routes)),
      ...addresses(demoPages.routes),
    ];

    // The /user group is split in two, one kept and one demo, so its own
    // address appears once more.
    expect(together.sort()).toEqual([...addresses(routes), '/user'].sort());
  });

  it('are listed when the setting is on, so the app is as before', () => {
    const app = appRoutes(listed([demoPages, notes], true));

    expect(routeFor(app, '/dashboard/analysis')).toBe('/dashboard/analysis');
    // The / redirect is upstream's, to the analysis dashboard.
    expect(app.find((route) => route.path === '/')?.redirect).toBe(
      '/dashboard/analysis',
    );
  });

  it('are left out when the setting is off: a demo address meets only the not-found route', () => {
    const app = appRoutes(listed([demoPages, notes], false));

    expect(routeFor(app, '/dashboard/analysis')).toBe('/*');
    expect(routeFor(app, '/user/register')).toBe('/user/*');
    // The developer's module and the login page keep working.
    expect(routeFor(app, '/notes')).toBe('/notes');
    expect(routeFor(app, '/user/login')).toBe('/user/login');
  });

  it("send / to the first module's first page when they are left out", () => {
    const app = appRoutes(listed([demoPages, notes], false));

    expect(app.find((route) => route.path === '/')?.redirect).toBe('/notes');
  });

  it('leave / to the not-found page when there is no module either', () => {
    expect(homeRoute([])).toEqual([]);
  });
});

describe('demoPagesShown', () => {
  it('reads DISPLAY_DEMO_PAGES=false as off, in any case and with spaces around', () => {
    expect(demoPagesShown('false')).toBe(false);
    expect(demoPagesShown(' FALSE ')).toBe(false);
  });

  it('reads it missing, empty or anything else as on, as the app was (AGENTS.md Clause 7.9)', () => {
    expect(demoPagesShown(undefined)).toBe(true);
    expect(demoPagesShown('')).toBe(true);
    expect(demoPagesShown('true')).toBe(true);
  });
});
