// Unit tests (FU) for turning config/routes.ts, upstream's list of routes,
// into React Router's (plan 2, Step 7; Decision 2), as Umi did when it built
// the app (its route `component`, `redirect` and `routes` keys).
//
// Story WFND.D4.DV.J4.A2: the menu, the redirects and the pages around them
// survive the swap.
import type { ReactElement } from 'react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { fromConfig } from './fromConfig';

// A page module, as import.meta.glob gives it: a function that loads it.
const page = (text: string) => async () => ({
  default: () => <p>{text}</p>,
});

// Shows where the router ended up, for the redirect tests.
function WhereAmI() {
  return <p>at {useLocation().pathname}</p>;
}

const LOADING = <p>loading</p>;

describe('fromConfig', () => {
  it("loads a route's page on its first visit, with the loading skeleton while it loads", async () => {
    let finishLoading: () => void = () => {};
    const slowPage = () =>
      new Promise<{ default: () => ReactElement }>((resolve) => {
        finishLoading = () => resolve({ default: () => <p>welcome page</p> });
      });
    const routes = fromConfig(
      [{ path: '/welcome', component: './Welcome' }],
      { '/src/pages/Welcome.tsx': slowPage },
      LOADING,
    );

    const screen = await render(
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: ['/welcome'] })}
      />,
    );

    await expect.element(screen.getByText('loading')).toBeVisible();
    finishLoading();
    await expect.element(screen.getByText('welcome page')).toBeVisible();
  });

  it('finds a page kept in a folder by its index file', async () => {
    const routes = fromConfig(
      [{ path: '/user/login', component: './user/login' }],
      { '/src/pages/user/login/index.tsx': page('login page') },
      LOADING,
    );

    const screen = await render(
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: ['/user/login'] })}
      />,
    );

    await expect.element(screen.getByText('login page')).toBeVisible();
  });

  it('sends a redirect on to its address, replacing it in the history', async () => {
    const routes = [
      ...fromConfig(
        [{ path: '/dashboard', redirect: '/dashboard/analysis' }],
        {},
        LOADING,
      ),
      { path: '/dashboard/analysis', element: <WhereAmI /> },
    ];
    const router = createMemoryRouter(routes, {
      initialEntries: ['/dashboard'],
    });

    const screen = await render(<RouterProvider router={router} />);

    await expect
      .element(screen.getByText('at /dashboard/analysis'))
      .toBeVisible();
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it("puts a route's routes under it as its children, keeping the menu's details", async () => {
    const routes = fromConfig(
      [
        {
          path: '/admin',
          name: 'admin',
          icon: 'crown',
          access: 'canAdmin',
          routes: [
            {
              path: '/admin/sub-page',
              name: 'sub-page',
              component: './Admin',
            },
          ],
        },
        { path: '/user', layout: false, routes: [] },
      ],
      { '/src/pages/Admin.tsx': page('admin page') },
      LOADING,
    );

    // What the layout's menu, the access rules and withLayout read.
    expect(routes[0]).toMatchObject({
      path: '/admin',
      name: 'admin',
      icon: 'crown',
      access: 'canAdmin',
    });
    expect(routes[0].children).toHaveLength(1);
    expect(routes[0].routes).toBe(routes[0].children);
    expect(routes[1].layout).toBe(false);

    const screen = await render(
      <RouterProvider
        router={createMemoryRouter(routes, {
          initialEntries: ['/admin/sub-page'],
        })}
      />,
    );
    // The parent has no page of its own, so its child shows in its place.
    await expect.element(screen.getByText('admin page')).toBeVisible();
  });

  it("stops at start-up, naming it, when a route's page doesn't exist", () => {
    expect(() =>
      fromConfig([{ path: '/nope', component: './nope' }], {}, LOADING),
    ).toThrow("config/routes.ts: no page './nope' in src/pages/");
  });
});
