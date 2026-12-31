// Integration tests (FI) for the profile page (plan 3, Step 7): the page with
// its real use cases and adapter, as the module's main/ wires it
// (ProfileRoute), the API answered by the module's fake API in this test's
// browser.
//
// Stories:
// - WACC.D2.US.J2.A1: I see my username, email, phone number, description
//   (or that I have none), role, and when the account was created and last
//   changed.
// - WACC.D2.US.J2.A2: I change my details; the screen then shows what the
//   backend returned; an error is shown at its field, and nothing changes.
import { taggedIt } from '@root/tests/taggedIt';
import { LocaleProvider } from '@shared/i18n';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import { accountsFakeApi } from '../main/fakeApi';
import ProfileRoute from '../main/ProfileRoute';

const it = taggedIt('WACC.D2.US.J2.A2');

// The module's fake API, and the CSRF token every write fetches first.
const worker = setupWorker(...csrfFakeApi, ...accountsFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

// Logged in as `login` (admin is tony-stark, user is peter-parker), with the
// seeded profiles, in English.
function loggedInAs(login: 'admin' | 'user') {
  localStorage.clear();
  localStorage.setItem('locale', 'en-US');
  localStorage.setItem('fake-api:access', JSON.stringify(login));
}

// The page as the app shows it, with the providers the app gives every page.
function openProfile() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <ProfileRoute />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  loggedInAs('admin');
});

describe('the profile page', () => {
  const it = taggedIt('WACC.D2.US.J2.A1');

  it('shows every field of my profile', async () => {
    const screen = await openProfile();

    await expect.element(screen.getByText('tony-stark')).toBeVisible();
    await expect.element(screen.getByText('tony@example.com')).toBeVisible();
    await expect.element(screen.getByText('0821000001')).toBeVisible();
    await expect.element(screen.getByText('super_admin')).toBeVisible();
    await expect
      .element(screen.getByText('Genius, billionaire, philanthropist.'))
      .toBeVisible();
    await expect.element(screen.getByText('Created')).toBeVisible();
    await expect.element(screen.getByText('Last changed')).toBeVisible();
  });

  it('says so when I have no description', async () => {
    loggedInAs('user');
    const screen = await openProfile();

    await expect.element(screen.getByText('peter-parker')).toBeVisible();
    await expect.element(screen.getByText('No description')).toBeVisible();
  });
});

describe('editing the profile', () => {
  it('saves a new description and shows what the backend returned', async () => {
    const screen = await openProfile();
    await screen.getByRole('button', { name: 'Edit' }).click();

    await screen.getByLabelText('Description').fill('I am Iron Man.');
    await screen.getByRole('button', { name: 'Save' }).click();

    await expect.element(screen.getByText('I am Iron Man.')).toBeVisible();
    await expect
      .element(screen.getByText('Your profile is saved.'))
      .toBeVisible();
  });

  it('removes the description', async () => {
    const screen = await openProfile();
    await screen.getByRole('button', { name: 'Edit' }).click();

    await screen.getByRole('button', { name: 'Remove description' }).click();

    await expect.element(screen.getByText('No description')).toBeVisible();
  });

  it('shows a username another account has at the username field, and changes nothing', async () => {
    const screen = await openProfile();
    await screen.getByRole('button', { name: 'Edit' }).click();

    await screen.getByLabelText('Username').fill('peter-parker');
    await screen.getByRole('button', { name: 'Save' }).click();

    await expect
      .element(screen.getByText('Username already exists.'))
      .toBeVisible();
    await screen.getByRole('button', { name: 'Cancel' }).click();
    await expect.element(screen.getByText('tony-stark')).toBeVisible();
  });

  it('asks for my current password when I change my email', async () => {
    const screen = await openProfile();
    await screen.getByRole('button', { name: 'Edit' }).click();

    await screen.getByLabelText('Email').fill('stark@example.com');
    await screen.getByRole('button', { name: 'Save' }).click();

    await expect
      .element(
        screen.getByText('Enter your current password to change your email.'),
      )
      .toBeVisible();
  });
});
