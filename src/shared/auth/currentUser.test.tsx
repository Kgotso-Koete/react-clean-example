// Unit tests (FU) for the logged-in person (plan 2, Step 5; Decision 5), a
// TanStack Query query in place of Umi's `initialState.currentUser`.
//
// Story WFND.D4.DV.J4.A2: the shell survives the swap. Umi fetched the person
// once at start-up, fetched again after logging in (`fetchUserInfo`), and
// cleared at logging out; upstream's src/base/app.test.tsx pinned the first two.
//
// Since plan 3's Step 2 the person is fetched by a function handed in at
// start-up (a port), so this shared code never imports upstream's generated
// service; src/main.tsx hands in upstream's `currentUser()`, without its own
// error message (`skipErrorHandler`). Story WMOD.D5.DV.J5.A2: the app behaves
// as before.
import { taggedIt } from '@root/tests/taggedIt';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import {
  forgetCurrentUser,
  refreshCurrentUser,
  setCurrentUserFetcher,
  useCurrentUser,
} from './currentUser';

const mocks = vi.hoisted(() => ({ queryCurrentUser: vi.fn() }));

// Most tests here prove this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

beforeEach(() => {
  // The fetcher src/main.tsx hands in at start-up, faked.
  setCurrentUserFetcher(mocks.queryCurrentUser);
});

afterEach(() => {
  setCurrentUserFetcher(undefined);
});

// Shows who is logged in, or that nobody is.
function WhoIsLoggedIn() {
  const { currentUser, isPending } = useCurrentUser();
  if (isPending) return <p>waiting</p>;
  return <p>{currentUser ? `logged in: ${currentUser.name}` : 'nobody'}</p>;
}

function withClient(client: QueryClient, children: ReactNode) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useCurrentUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches the logged-in person with the fetcher handed in at start-up', async () => {
    mocks.queryCurrentUser.mockResolvedValue({
      name: 'Test User',
      access: 'admin',
    });

    const screen = await render(
      withClient(new QueryClient(), <WhoIsLoggedIn />),
    );

    await expect
      .element(screen.getByText('logged in: Test User'))
      .toBeVisible();
    expect(mocks.queryCurrentUser).toHaveBeenCalledTimes(1);
  });

  it('has nobody when the API says nobody is logged in (a 401)', async () => {
    mocks.queryCurrentUser.mockRejectedValue(new Error('401 Unauthorized'));

    const screen = await render(
      withClient(new QueryClient(), <WhoIsLoggedIn />),
    );

    await expect.element(screen.getByText('nobody')).toBeVisible();
  });

  it('fetches once, not again for every screen that asks, as Umi fetched once', async () => {
    mocks.queryCurrentUser.mockResolvedValue({ name: 'Test User' });

    const screen = await render(
      withClient(
        new QueryClient(),
        <>
          <WhoIsLoggedIn />
          <WhoIsLoggedIn />
        </>,
      ),
    );

    await expect
      .element(screen.getByText('logged in: Test User').first())
      .toBeVisible();
    // The window gaining focus again doesn't fetch it again either.
    window.dispatchEvent(new Event('focus'));
    expect(mocks.queryCurrentUser).toHaveBeenCalledTimes(1);
  });
});

describe('refreshCurrentUser and forgetCurrentUser', () => {
  it('fetch the person again after logging in, returning them, as fetchUserInfo did', async () => {
    const client = new QueryClient();
    mocks.queryCurrentUser.mockResolvedValue({
      name: 'Fetched User',
      access: 'user',
    });

    const user = await refreshCurrentUser(client);

    expect(user).toEqual({ name: 'Fetched User', access: 'user' });
  });

  it('forget them at logging out', async () => {
    const client = new QueryClient();
    mocks.queryCurrentUser.mockResolvedValue({ name: 'Test User' });
    await refreshCurrentUser(client);

    forgetCurrentUser(client);

    expect(client.getQueryData(['currentUser'])).toBeUndefined();
  });
});

describe('setCurrentUserFetcher', () => {
  // Its own story: the shell is handed what it needs at start-up.
  const it = taggedIt('WMOD.D5.DV.J5.A2');

  it('asking for the person before a fetcher is handed in fails, saying so', async () => {
    setCurrentUserFetcher(undefined);

    await expect(refreshCurrentUser(new QueryClient())).rejects.toThrow(
      'currentUser: no fetcher was handed in at start-up (setCurrentUserFetcher)',
    );
  });
});
