// Integration tests (FI) for the users page (plan 5): the page with its real
// use cases and adapter, as the module's main/ wires it (UsersRoute), the API
// answered by the module's fake API in this test's browser.
//
// Story WADM.D1.US.J1.A1: a table of accounts, 20 a page, with the total,
// sortable; most recently changed first.
import { taggedIt } from '@root/tests/taggedIt';
import { LocaleProvider } from '@shared/i18n';
import { api } from '@shared/mocks/api';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { MemoryRouter } from 'react-router';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import { usersFakeApi } from '../main/fakeApi';
import UsersRoute from '../main/UsersRoute';

// The accounts module's fake API answers the profile in the app; this module
// may not import it, so the test answers that one route itself, as the
// backend would for the two fake logins.
const profileStandIn = api.get('/api/v1/account/profile/', () =>
  HttpResponse.json({
    role:
      JSON.parse(localStorage.getItem('fake-api:access') ?? '""') === 'admin'
        ? 'super_admin'
        : 'user',
  }),
);

const worker = setupWorker(...csrfFakeApi, profileStandIn, ...usersFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  // Logged in as admin (tony-stark, a super admin), in English.
  localStorage.clear();
  localStorage.setItem('locale', 'en-US');
  localStorage.setItem('fake-api:access', JSON.stringify('admin'));
});

function openUsers() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <MemoryRouter>
          <UsersRoute />
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe('the users page', () => {
  const it = taggedIt('WADM.D1.US.J1.A1');

  it('shows the accounts, with their details and the total', async () => {
    const screen = await openUsers();

    await expect.element(screen.getByText('ororo-munroe')).toBeVisible();
    await expect.element(screen.getByText('ororo@example.com')).toBeVisible();
    await expect.element(screen.getByText('16 accounts')).toBeVisible();
  });
});

// Plan 5, Step 4. Which rows offer actions, switching off, admin rights, and
// a 403 when my role changed meanwhile.
describe('actions only where my role allows', () => {
  const it = taggedIt('WADM.D2.US.J2.A5');

  it("offers none on a super admin's row, and some on a user's", async () => {
    const screen = await openUsers();

    await expect
      .element(screen.getByRole('button', { name: 'Edit bruce-wayne' }))
      .toBeVisible();
    await expect
      .element(screen.getByRole('button', { name: 'Edit ororo-munroe' }))
      .not.toBeInTheDocument();
  });
});

describe('switching an account off', () => {
  const it = taggedIt('WADM.D2.US.J2.A4');

  it('asks first, then shows it off', async () => {
    const screen = await openUsers();
    await screen
      .getByRole('button', { name: 'Switch off bruce-wayne' })
      .click();
    await expect
      .element(screen.getByText(/they can't log in, every session/))
      .toBeVisible();
    await screen
      .getByRole('button', { name: 'Switch off', exact: true })
      .click();

    await expect
      .element(screen.getByRole('button', { name: 'Switch on bruce-wayne' }))
      .toBeVisible();
  });
});

describe('taking admin rights away', () => {
  const it = taggedIt('WADM.D3.US.J3.A2');

  it('asks first, then shows the account as a user', async () => {
    const screen = await openUsers();
    await screen
      .getByRole('button', { name: 'Take admin rights from miles-morales' })
      .click();
    await screen
      .getByRole('button', { name: 'Take away', exact: true })
      .click();

    await expect
      .element(
        screen.getByRole('button', { name: 'Make miles-morales an admin' }),
      )
      .toBeVisible();
  });
});

describe('a role that changed meanwhile', () => {
  const it = taggedIt('WADM.D4.US.J4.A1', 'WADM.D2.US.J2.A5');

  it('says so readably, and the screens follow my role as it now is', async () => {
    const screen = await openUsers();
    await expect
      .element(screen.getByRole('button', { name: 'Edit bruce-wayne' }))
      .toBeVisible();

    // My role changes behind the screen's back: the fake login is now a user.
    localStorage.setItem('fake-api:access', JSON.stringify('user'));
    await screen
      .getByRole('button', { name: 'Switch off bruce-wayne' })
      .click();
    await screen
      .getByRole('button', { name: 'Switch off', exact: true })
      .click();

    await expect
      .element(screen.getByText("You don't have access to this."))
      .toBeVisible();
    await expect
      .element(screen.getByRole('button', { name: 'Edit bruce-wayne' }))
      .not.toBeInTheDocument();
  });
});

// Plan 5, Step 3. The forms open from the page's button and each row's
// actions; bruce-wayne is a user, whom a super admin manages.
describe('creating an account', () => {
  const it = taggedIt('WADM.D2.US.J2.A1');

  it('adds it, and the table shows it', async () => {
    const screen = await openUsers();
    await screen.getByRole('button', { name: 'New account' }).click();

    const form = screen.getByRole('dialog');
    await form.getByLabelText('Username').fill('kamala-khan');
    await form.getByLabelText('Email').fill('kamala@example.com');
    await form.getByLabelText('Phone number').fill('0821000117');
    await form
      .getByLabelText('Password', { exact: true })
      .fill('MsMarvel2024!x');
    await form.getByLabelText('Password again').fill('MsMarvel2024!x');
    await form.getByRole('button', { name: 'Create' }).click();

    await expect.element(screen.getByText('kamala-khan')).toBeVisible();
    await expect.element(screen.getByText('17 accounts')).toBeVisible();
  });
});

describe('correcting an account', () => {
  const it = taggedIt('WADM.D2.US.J2.A2');

  it("changes a row's description", async () => {
    const screen = await openUsers();
    await screen.getByRole('button', { name: 'Edit bruce-wayne' }).click();

    const form = screen.getByRole('dialog');
    await expect
      .element(form.getByLabelText('Email'))
      .toHaveValue('bruce@example.com');
    await form.getByLabelText('Description').fill('The night watch.');
    await form.getByRole('button', { name: 'Save' }).click();

    await expect.element(screen.getByText('The night watch.')).toBeVisible();
  });
});

describe('setting a password', () => {
  const it = taggedIt('WADM.D2.US.J2.A3');

  it("sets it, and says the account's sessions have ended", async () => {
    const screen = await openUsers();
    await screen
      .getByRole('button', { name: 'Set password for bruce-wayne' })
      .click();

    const form = screen.getByRole('dialog');
    await form
      .getByLabelText('New password', { exact: true })
      .fill('DarkKnight2024!');
    await form.getByLabelText('New password again').fill('DarkKnight2024!');
    await form.getByRole('button', { name: 'Set password' }).click();

    await expect
      .element(
        screen.getByText(
          "bruce-wayne's password is set, and their sessions have ended.",
        ),
      )
      .toBeVisible();
  });
});
