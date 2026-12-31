// Integration tests (FI) for the sign-up page (plan 4, Step 4): the page with
// its real use case and adapter, as the module's main/ wires it
// (SignUpRoute), the API answered by the module's fake API in this test's
// browser.
//
// Story WACC.D1.VI.J1.A1: the form asks for all four fields; a broken rule is
// shown at its field before anything is sent; a username, email or phone
// number in use (409) is shown at that field, and nothing else is cleared;
// success shows a way to log in, and doesn't log me in.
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
import SignUpRoute from '../main/SignUpRoute';
import { accountsSession } from '../main/session';

const it = taggedIt('WACC.D1.VI.J1.A1');

const worker = setupWorker(...csrfFakeApi, ...accountsFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('locale', 'en-US');
});

// The page at /signup, as the app shows it, in a router (its "Log in" link,
// and the home page a logged-in person is sent to).
function openSignUp() {
  const router = createMemoryRouter(
    [
      { path: '/signup', element: <SignUpRoute /> },
      { path: '/login', element: <p>the login page</p> },
      { path: '/', element: <p>the home page</p> },
    ],
    { initialEntries: ['/signup'] },
  );
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <RouterProvider router={router} />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

// Story WACC.D1.VI.J2.A2: logged in, the sign-up page sends me into the app
// instead, since the backend refuses a sign-up while I'm logged in (403).
describe('when I am already logged in', () => {
  const it = taggedIt('WACC.D1.VI.J2.A2');
  afterEach(() => setCurrentUserFetcher(undefined));

  it('sends me into the app', async () => {
    localStorage.setItem('fake-api:access', JSON.stringify('user'));
    setCurrentUserFetcher(accountsSession.currentUser);
    const screen = await openSignUp();

    await expect.element(screen.getByText('the home page')).toBeVisible();
  });
});

async function fillIn(
  screen: Awaited<ReturnType<typeof openSignUp>>,
  values: Record<string, string>,
) {
  await screen.getByLabelText('Username').fill(values.username);
  await screen.getByLabelText('Email').fill(values.email);
  await screen.getByLabelText('Phone number').fill(values.phoneNumber);
  await screen.getByLabelText('Password').fill(values.password);
}

const MILES = {
  username: 'miles-morales',
  email: 'miles@example.com',
  phoneNumber: '0821000016',
  password: 'SpiderVerse2024!',
};

describe('the sign-up page', () => {
  it('creates my account, then offers a way to log in', async () => {
    const screen = await openSignUp();

    await fillIn(screen, MILES);
    await screen.getByRole('button', { name: 'Sign up' }).click();

    await expect
      .element(screen.getByText('Your account is ready.'))
      .toBeVisible();
    await screen.getByRole('link', { name: 'Log in' }).click();
    await expect.element(screen.getByText('the login page')).toBeVisible();
  });

  it('shows a broken rule at its field, before anything is sent', async () => {
    const screen = await openSignUp();

    await fillIn(screen, { ...MILES, password: 'short' });
    await screen.getByRole('button', { name: 'Sign up' }).click();

    await expect
      .element(screen.getByText('A password is 12 to 128 characters.'))
      .toBeVisible();
  });

  it('shows a username already in use at its field, and keeps the rest', async () => {
    const screen = await openSignUp();

    await fillIn(screen, { ...MILES, username: 'peter-parker' });
    await screen.getByRole('button', { name: 'Sign up' }).click();

    await expect
      .element(screen.getByText('Username already exists.'))
      .toBeVisible();
    await expect
      .element(screen.getByLabelText('Email'))
      .toHaveValue('miles@example.com');
  });
});
