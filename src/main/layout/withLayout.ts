// Which routes our layout wraps (plan 2, Step 4; Decision 23).
//
// Every route not marked `layout: false` goes under one parent route at `/`,
// whose element is our layout; the routes marked `layout: false` (upstream's
// login and register pages, and the `/` redirect) stay outside it. That is
// the rule Umi's layout plugin applied when the app was built (`api.addLayouts`,
// test `route.layout !== false`, node_modules/@umijs/plugins/dist/layout.js,
// line 754). Under Umi this runs from the `patchClientRoutes` hook in
// src/app.tsx; in plan 2's Step 7 it prepares React Router's routes.

// The one thing withLayout reads from a route; everything else is kept as is.
type Route = { layout?: boolean; [key: string]: any };

// The parent route it adds, which the layout's menu reads too. (Its id keeps
// the name from plan 2, when our shell lived in src/platform/.)
export const LAYOUT_ROUTE_ID = 'platform-layout';

export function withLayout<R extends Route>(
  routes: R[],
  // Builds the layout's element from the routes it wraps (for its menu).
  layoutElement: (inside: R[]) => unknown,
): Route[] {
  const inside = routes.filter((route) => route.layout !== false);
  const outside = routes.filter((route) => route.layout === false);
  const layoutRoute = {
    id: LAYOUT_ROUTE_ID,
    path: '/',
    element: layoutElement(inside),
    // React Router reads `children`; ProLayout's menu reads `routes`, as Umi
    // set both on every route with children.
    children: inside,
    routes: inside,
  };
  // The routes outside the layout come first: React Router scores two routes
  // at the same address equally and takes the first, and the layout route
  // sits at `/`, as upstream's `/` redirect does. Listed first, the redirect
  // wins, as it did under Umi.
  return [...outside, layoutRoute];
}
