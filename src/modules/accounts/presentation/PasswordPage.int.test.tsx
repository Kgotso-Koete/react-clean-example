// Integration tests (FI) for the password page (plan 4, Step 7): the page with
// its real use case and adapter, as the module's main/ wires it
// (PasswordRoute), the API answered by the module's fake API in this test's
// browser.
//
// Story WACC.D2.US.J3.A1: the new password's rules show as I type; a wrong
// current password (403) is shown at that field; success ends every session
// I have, and takes me to the login page, told so.
import { taggedIt } from '@root/tests/taggedIt';
import { LocaleProvider } from '@shared/i18n';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import { accountsFakeApi } from '../main/fakeApi';
import PasswordRoute from '../main/PasswordRoute';

const it = taggedIt('WACC.D2.US.J3.A1');

const worker = setupWorker(...csrfFakeApi, ...accountsFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  // Logged in as user (peter-parker), in English.
  localStorage.clear();
  localStorage.setItem('locale', 'en-US');
  localStorage.setItem('fake-api:access', JSON.stringify('user'));
});

function openPassword() {
  const router = createMemoryRouter(
    [
      { path: '/me/password', element: <PasswordRoute /> },
      { path: '/login', element: <p>the login page</p> },
    ],
    { initialEntries: ['/me/password'] },
  );
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <RouterProvider router={router} />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe('the password page', () => {
  it('changes my password, then takes me to the login page', async () => {
    const screen = await openPassword();

    await screen.getByLabelText('Current password').fill('ant.design');
    await screen
      .getByLabelText('New password', { exact: true })
      .fill('WebSlinger2024!');
    await screen.getByLabelText('New password again').fill('WebSlinger2024!');
    await screen.getByRole('button', { name: 'Change password' }).click();

    await expect.element(screen.getByText('the login page')).toBeVisible();
  });

  it('shows a wrong current password at its field', async () => {
    const screen = await openPassword();

    await screen.getByLabelText('Current password').fill('not-it');
    await screen
      .getByLabelText('New password', { exact: true })
      .fill('WebSlinger2024!');
    await screen.getByLabelText('New password again').fill('WebSlinger2024!');
    await screen.getByRole('button', { name: 'Change password' }).click();

    await expect.element(screen.getByText('Invalid password.')).toBeVisible();
  });

  it("shows the new password's rule before I type", async () => {
    const screen = await openPassword();

    await expect
      .element(
        screen.getByText(
          '12 to 128 characters, with a letter, a digit and one of !@#$%^&*()_+-=[]{}|;:,.<>?',
        ),
      )
      .toBeVisible();
  });
});
