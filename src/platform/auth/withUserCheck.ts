// Puts every route under one route with no address of its own, whose element
// is RequireUser (plan 2, Step 5), so the login rule applies to every address
// in one place, as Umi's start-up did. A route with no address matches
// whatever its routes match. Under Umi this runs from src/app.tsx's
// patchClientRoutes; in plan 2's Step 7 it prepares React Router's routes.

type Route = { [key: string]: any };

export function withUserCheck(routes: Route[], check: unknown): Route[] {
  return [{ id: 'platform-user-check', element: check, children: routes }];
}
