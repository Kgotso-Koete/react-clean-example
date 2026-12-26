// Marks the routes the access rules close (plan 2, Step 5): our own copy of
// what Umi's `useAccessMarkedRoutes` did (src/.umi/plugin-access/index.tsx).
// A marked route (`unaccessible: true`) is hidden from the menu, and its page
// shows the 403 in place (src/platform/layout/).
//
// The rules: a route's `access` names a rule in the access object (upstream's
// src/access.ts, such as canAdmin). A rule that is true opens it; false, or a
// rule that doesn't exist, closes it; a function is asked about the route. A
// route without `access` takes its parent's rule, asked about the parent.
// A route whose own routes are all closed is closed too.
//
// Unlike Umi's, it returns marked copies and leaves the routes it's given as
// they are.

type Route = {
  access?: string;
  children?: Route[];
  routes?: Route[];
  unaccessible?: boolean;
  [key: string]: any;
};

type Rules = Record<string, unknown>;

function mark(
  route: Route,
  rules: Rules,
  parentAccess?: string,
  parentRoute?: Route,
): Route {
  let accessCode = route.access;
  // A route without its own rule is checked with its parent's, about the
  // parent.
  let askedAbout = route;
  if (!accessCode && parentAccess) {
    accessCode = parentAccess;
    askedAbout = parentRoute as Route;
  }

  let unaccessible = false;
  if (typeof accessCode === 'string') {
    const rule = rules[accessCode];
    if (typeof rule === 'function') {
      unaccessible = !rule(askedAbout);
    } else if (typeof rule === 'boolean') {
      unaccessible = !rule;
    } else if (typeof rule === 'undefined') {
      unaccessible = true;
    }
  }

  const marked: Route = { ...route, unaccessible };
  for (const key of ['children', 'routes'] as const) {
    const sub = route[key];
    if (sub?.length) {
      marked[key] = sub.map((child) => mark(child, rules, accessCode, route));
      // A route whose own routes are all closed is closed too.
      if (marked[key]?.every((child) => child.unaccessible)) {
        marked.unaccessible = true;
      }
    }
  }
  return marked;
}

export function markAccess(routes: Route[], rules: Rules): Route[] {
  return routes.map((route) => mark(route, rules));
}
