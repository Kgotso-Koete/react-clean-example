// Unit tests (FU) for withLayout (plan 2, Step 4; Decision 23): which routes
// our layout wraps, against upstream's real route list.
//
// Story WFND.D4.DV.J4.A2: the shell around the pages survives the swap.
// Umi's layout plugin wrapped every route not marked `layout: false`
// (`api.addLayouts`, test `route.layout !== false`,
// node_modules/@umijs/plugins/dist/layout.js, line 754); withLayout must give
// the same answer for the same routes.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import routes from '../../../config/routes';
import { withLayout } from './withLayout';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

// A stand-in for our layout's element: it records the routes it was given.
const layoutElement = (inside: unknown[]) => ({ layoutFor: inside });

describe('withLayout', () => {
  it("puts every route not marked layout: false inside the layout, as Umi's layout plugin did", () => {
    const result = withLayout(routes, layoutElement);
    const layoutRoute = result.find((route) => route.id === 'platform-layout');

    // Upstream's top-level routes without `layout: false`, in their order.
    expect(
      layoutRoute?.children?.map((route: { path: string }) => route.path),
    ).toEqual([
      '/welcome',
      '/admin',
      '/dashboard',
      '/form',
      '/list',
      '/profile',
      '/result',
      '/exception',
      '/account',
      '/chatbot',
      '/*',
    ]);
  });

  it('leaves the routes marked layout: false outside it: the login pages and the / redirect', () => {
    const result = withLayout(routes, layoutElement);
    const outside = result.filter((route) => route.id !== 'platform-layout');

    expect(outside.map((route) => route.path)).toEqual(['/user', '/']);
    expect(outside.every((route) => route.layout === false)).toBe(true);
  });

  it('gives the layout route its routes, at /, both as children and as `routes`', () => {
    const result = withLayout(routes, layoutElement);
    const layoutRoute = result.find((route) => route.id === 'platform-layout');

    expect(layoutRoute?.path).toBe('/');
    // React Router reads `children`; ProLayout's menu reads `routes`, as Umi
    // set both on every route with children
    // (node_modules/@umijs/renderer-react/dist/routes.js).
    expect(layoutRoute?.routes).toBe(layoutRoute?.children);
    // The layout's element is built from the routes it wraps, for its menu.
    expect(layoutRoute?.element).toEqual({
      layoutFor: layoutRoute?.children,
    });
  });

  it("puts the routes outside the layout first, so the / redirect wins over the layout's own /", () => {
    // React Router scores two routes at the same address equally and takes
    // the first; the layout route sits at / too, and Umi listed the
    // redirect before it, so opening / goes to the dashboard
    // (e2e/safety-net/shell.spec.ts, "opening / logged in lands on the
    // analysis dashboard").
    const result = withLayout(routes, layoutElement);

    expect(result.map((route) => route.id ?? route.path)).toEqual([
      '/user',
      '/',
      'platform-layout',
    ]);
  });

  it('leaves the list it is given unchanged', () => {
    const before = JSON.stringify(routes);

    withLayout(routes, layoutElement);

    expect(JSON.stringify(routes)).toBe(before);
  });
});
