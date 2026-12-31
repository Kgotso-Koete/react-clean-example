// Integration tests (FI) for the log-in page (plan 4, Step 5): the page with
// its real use case and adapter, as the module's main/ wires it (LogInRoute),
// the API answered by the module's fake API in this test's browser.
//
// Story WACC.D1.VI.J2.A1: one field takes my username or my email; success
// lands on the page I was trying to reach, or the home page; an unknown
// account and a wrong password show the same message.
import { taggedIt } from '@root/tests/taggedIt';
import { setCurrentUserFetcher } from '@shared/auth/currentUser';
import { LocaleProvider } from '@shared/i18n';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { createMemoryRouter, RouterProvider } from 'react-router';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
} from 'vitest';
import { render } from 'vitest-browser-react';
import { accountsFakeApi } from '../main/fakeApi';
import LogInRoute from '../main/LogInRoute';
import { accountsSession } from '../main/session';

const it = taggedIt('WACC.D1.VI.J2.A1');

const worker = setupWorker(...csrfFakeApi, ...accountsFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  // Nobody logged in, in English.
  localStorage.clear();
  localStorage.setItem('locale', 'en-US');
});

// The log-in page at `address`, with the two pages it may send me to.
function openLogIn(address: string) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <LogInRoute /> },
      { path: '/', element: <p>the home page</p> },
      { path: '/me/profile', element: <p>my profile page</p> },
    ],
    { initialEntries: [address] },
  );
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <RouterProvider router={router} />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe('the log-in page', () => {
  it('logs me in by username and lands on the home page', async () => {
    const screen = await openLogIn('/login');

    await screen.getByLabelText('Username or email').fill('peter-parker');
    await screen.getByLabelText('Password').fill('ant.design');
    await screen.getByRole('button', { name: 'Log in' }).click();

    await expect.element(screen.getByText('the home page')).toBeVisible();
  });

  it('logs me in by email and lands on the page I was trying to reach', async () => {
    const screen = await openLogIn('/login?redirect=%2Fme%2Fprofile');

    await screen.getByLabelText('Username or email').fill('tony@example.com');
    await screen.getByLabelText('Password').fill('ant.design');
    await screen.getByRole('button', { name: 'Log in' }).click();

    await expect.element(screen.getByText('my profile page')).toBeVisible();
  });

  // Plan 4, Step 6 (P4-AD6). Story WACC.D1.US.J1.A2: sent here because my
  // session ended, I'm told so plainly.
  describe('after a session ended', () => {
    const it = taggedIt('WACC.D1.US.J1.A2');

    it('says so, when that is why I was sent here', async () => {
      const screen = await openLogIn('/login?ended=1&redirect=%2Fme%2Fprofile');

      await expect
        .element(
          screen.getByText('Your session has ended. Please log in again.'),
        )
        .toBeVisible();
    });
  });

  // Found by the Human Designer on 2026-12-31: opened by someone already
  // logged in, the page showed its form, and logging in was refused (403,
  // "You are already authenticated. Consider logging out.", as the backend
  // answers). Someone already logged in has nothing to do here, so they go on
  // to the page they were trying to reach. Story WACC.D1.VI.J2.A2: logged in,
  // the login page sends me into the app instead.
  describe('when I am already logged in', () => {
    const it = taggedIt('WACC.D1.VI.J2.A2');
    afterEach(() => setCurrentUserFetcher(undefined));

    it('sends me on to the page I was trying to reach', async () => {
      localStorage.setItem('fake-api:access', JSON.stringify('user'));
      setCurrentUserFetcher(accountsSession.currentUser);
      const screen = await openLogIn('/login?redirect=%2Fme%2Fprofile');

      await expect.element(screen.getByText('my profile page')).toBeVisible();
    });
  });

  it('shows the same message for a wrong password and an unknown account', async () => {
    const screen = await openLogIn('/login');

    await screen.getByLabelText('Username or email').fill('nobody-here');
    await screen.getByLabelText('Password').fill('wrong-one');
    await screen.getByRole('button', { name: 'Log in' }).click();

    await expect
      .element(screen.getByText('Invalid username or password.'))
      .toBeVisible();
  });
});
