// Turns config/routes.ts, upstream's list of routes, into React Router's
// (plan 2, Step 7; Decision 2), as Umi did when it built the app:
//
// - `component: './Welcome'` is the page in src/pages/ (`Welcome.tsx`, or
//   `Welcome/index.tsx` for a page kept in a folder), loaded on its first
//   visit, with the loading skeleton while it loads, as Umi's React.lazy and
//   Suspense did (src/.umi/core/route.tsx);
// - `redirect` sends the visit on to its address, replacing it in the
//   history, as Umi's <Navigate replace> did;
// - `routes` become `children`, which React Router reads; `routes` stays too,
//   for ProLayout's menu, as Umi kept both;
// - everything else (`name`, `icon`, `access`, `layout`) is kept as it is, for
//   the menu, the access rules and withLayout.
//
// The pages come from import.meta.glob, so Vite knows them when it builds and
// a test can hand in its own.
import { type ComponentType, lazy, type ReactNode, Suspense } from 'react';
import { Navigate } from 'react-router';

export type ConfigRoute = {
  path?: string;
  component?: string;
  redirect?: string;
  routes?: ConfigRoute[];
  name?: string;
  icon?: string;
  access?: string;
  layout?: boolean;
  [key: string]: unknown;
};

// What import.meta.glob('/src/pages/**/*.tsx') gives: a function per file.
export type PageModules = Record<
  string,
  () => Promise<{ default: ComponentType }>
>;

// A route as React Router reads it, with the details above kept.
export type Route = Omit<ConfigRoute, 'routes'> & {
  element?: ReactNode;
  children?: Route[];
  routes?: Route[];
};

// './user/login' is src/pages/user/login.tsx or src/pages/user/login/index.tsx.
function findPage(component: string, pages: PageModules) {
  const name = component.replace(/^\.\//, '');
  const load =
    pages[`/src/pages/${name}.tsx`] ?? pages[`/src/pages/${name}/index.tsx`];
  if (!load) {
    throw new Error(`config/routes.ts: no page '${component}' in src/pages/`);
  }
  return load;
}

export function fromConfig(
  routes: ConfigRoute[],
  pages: PageModules,
  loading: ReactNode,
): Route[] {
  return routes.map(({ component, redirect, routes: inside, ...rest }) => {
    const route: Route = { ...rest };
    if (component) {
      const Page = lazy(findPage(component, pages));
      route.element = (
        <Suspense fallback={loading}>
          <Page />
        </Suspense>
      );
    }
    if (redirect) {
      route.element = <Navigate to={redirect} replace />;
    }
    if (inside) {
      const children = fromConfig(inside, pages, loading);
      route.children = children;
      route.routes = children;
    }
    return route;
  });
}
