// Unit tests (FU) for the menu's icons (plan 2, Step 4; Decision 4).
//
// Story WFND.D4.DV.J4.A2: the shell around the pages survives the swap.
// config/routes.ts names each menu icon as a word ('dashboard', 'user');
// Umi's layout turned each into an @ant-design/icons component at start-up:
// the word with its first letter capitalised, then that name or the name plus
// "Outlined" (src/.umi/plugin-layout/runtime.tsx, formatIcon and
// patchRoutes). iconFor must do the same.
import {
  DashboardOutlined,
  DesktopOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { taggedIt } from '@root/tests/taggedIt';
import { isValidElement } from 'react';
import { describe, expect } from 'vitest';
import routes from '../../../config/routes';
import { iconFor, withIcons } from './icons';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

// Every icon name config/routes.ts uses, at any depth.
function iconNames(list: any[]): string[] {
  return list.flatMap((route) => [
    ...(route.icon ? [route.icon] : []),
    ...iconNames(route.routes ?? []),
  ]);
}

describe('iconFor', () => {
  it("gives every icon config/routes.ts names an icon, as Umi's layout did", () => {
    const names = iconNames(routes);
    expect(names.length).toBeGreaterThan(20);

    const missing = names.filter((name) => !isValidElement(iconFor(name)));

    expect(missing).toEqual([]);
  });

  it('names them as Umi did: the word capitalised, plus "Outlined"', () => {
    expect((iconFor('dashboard') as any).type).toBe(DashboardOutlined);
    expect((iconFor('user') as any).type).toBe(UserOutlined);
  });

  it('gives no icon for a name it does not know, as Umi gave none', () => {
    expect(iconFor('no-such-icon')).toBeUndefined();
  });
});

describe('withIcons', () => {
  // Umi swapped every route's icon word for its icon, at every depth, before
  // the menu was drawn (src/.umi/plugin-layout/runtime.tsx, patchRoutes).
  it("swaps each route's icon word for its icon, at every depth", () => {
    const [dashboard] = withIcons([
      {
        path: '/dashboard',
        icon: 'dashboard',
        routes: [{ path: '/dashboard/workplace', icon: 'desktop' }],
      },
    ]);

    expect((dashboard.icon as any).type).toBe(DashboardOutlined);
    expect(((dashboard.routes as any[])[0].icon as any).type).toBe(
      DesktopOutlined,
    );
  });

  it('swaps them under `children` too, which ProLayout reads before `routes`', () => {
    // Umi's routes carry each sub-list as both `children` and `routes`
    // (node_modules/@umijs/renderer-react/dist/routes.js); ProLayout's menu
    // reads `item.children || item.routes` (@umijs/route-utils).
    const sub = [{ path: '/dashboard/workplace', icon: 'desktop' }];
    const [dashboard] = withIcons([
      { path: '/dashboard', icon: 'dashboard', children: sub, routes: sub },
    ]);

    expect(((dashboard.children as any[])[0].icon as any).type).toBe(
      DesktopOutlined,
    );
    expect(dashboard.routes).toBe(dashboard.children);
  });

  it('keeps everything else, and leaves the list it is given unchanged', () => {
    const list = [{ path: '/welcome', icon: 'smile', name: 'welcome' }];
    const before = JSON.stringify(list);

    const [welcome] = withIcons(list);

    expect(welcome.name).toBe('welcome');
    expect(welcome.path).toBe('/welcome');
    expect(JSON.stringify(list)).toBe(before);
  });
});
