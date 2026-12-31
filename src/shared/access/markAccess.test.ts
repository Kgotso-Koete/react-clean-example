// Unit tests (FU) for marking the routes the access rules close (plan 2,
// Step 5): our own copy of what Umi's `useAccessMarkedRoutes` did
// (src/.umi/plugin-access/index.tsx), which the layout uses to hide those
// routes from the menu and show the 403 on their pages.
//
// Story WFND.D4.DV.J4.A2: logged in as admin, the Admin menu item shows; as
// user, it doesn't, and /admin/sub-page shows the 403. The rules themselves
// are upstream's src/access.ts (canAdmin), unchanged.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { markAccess } from './markAccess';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

const routes = () => [
  { path: '/welcome' },
  {
    path: '/admin',
    access: 'canAdmin',
    children: [{ path: '/admin/sub-page' }],
  },
];

describe('markAccess', () => {
  it('marks a route whose rule says no, and its routes, which take its rule', () => {
    const [welcome, admin] = markAccess(routes(), { canAdmin: false });

    expect(welcome.unaccessible).toBe(false);
    expect(admin.unaccessible).toBe(true);
    expect(admin.children?.[0].unaccessible).toBe(true);
  });

  it('leaves them open when the rule says yes', () => {
    const [, admin] = markAccess(routes(), { canAdmin: true });

    expect(admin.unaccessible).toBe(false);
    expect(admin.children?.[0].unaccessible).toBe(false);
  });

  it('treats a rule that is a function as a question about the route', () => {
    const [, admin] = markAccess(routes(), {
      canAdmin: (route: { path: string }) => route.path === '/admin',
    });

    expect(admin.unaccessible).toBe(false);
  });

  it("closes a route whose rule doesn't exist, as Umi did", () => {
    const [, admin] = markAccess(routes(), {});

    expect(admin.unaccessible).toBe(true);
  });

  it('closes a route whose own routes are all closed', () => {
    const [parent] = markAccess(
      [{ path: '/p', children: [{ path: '/p/a', access: 'nope' }] }],
      { nope: false },
    );

    expect(parent.unaccessible).toBe(true);
  });

  it('marks under `routes` as well as `children`, and leaves the list it is given unchanged', () => {
    const list = [
      { path: '/admin', access: 'canAdmin', routes: [{ path: '/admin/x' }] },
    ];
    const before = JSON.stringify(list);

    const [admin] = markAccess(list, { canAdmin: false });

    expect(admin.routes?.[0].unaccessible).toBe(true);
    expect(JSON.stringify(list)).toBe(before);
  });
});
