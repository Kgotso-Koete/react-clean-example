// Integration tests (FI) for my organizations' page (plan 6, Step 2): the page
// with its real use cases and adapter, as the module's main/ wires it, the API
// answered by the module's fake API in this test's browser.
import { taggedIt } from '@root/tests/taggedIt';
import { LocaleProvider } from '@shared/i18n';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { MemoryRouter } from 'react-router';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import { organizationsFakeApi } from '../main/fakeApi';
import OrganizationsRoute from '../main/OrganizationsRoute';

const worker = setupWorker(...csrfFakeApi, ...organizationsFakeApi);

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

function openOrganizations() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <MemoryRouter>
          <OrganizationsRoute />
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe('my organizations', () => {
  const it = taggedIt('WORG.D1.OM.J1.A1');

  it('shows each with my role, its member count and its description', async () => {
    const screen = await openOrganizations();

    await expect
      .element(screen.getByRole('link', { name: 'Daily Bugle' }))
      .toBeVisible();
    await expect
      .element(screen.getByText('The city news, every morning.'))
      .toBeVisible();
    await expect.element(screen.getByText('4 organizations')).toBeVisible();
  });
});

describe('creating an organization', () => {
  const it = taggedIt('WORG.D1.US.J1.A1');

  it('refuses a broken name at its field, then adds a good one, as its owner', async () => {
    const screen = await openOrganizations();
    await screen.getByRole('button', { name: 'New organization' }).click();

    const form = screen.getByRole('dialog');
    await form.getByLabelText('Name').fill('Four!');
    await form.getByLabelText('Description').fill('A family of explorers.');
    await form.getByRole('button', { name: 'Create' }).click();
    await expect
      .element(form.getByText('Letters, digits, spaces, _ and - only.'))
      .toBeVisible();

    await form.getByLabelText('Name').fill('Fantastic Four');
    await form.getByRole('button', { name: 'Create' }).click();

    await expect
      .element(screen.getByRole('link', { name: 'Fantastic Four' }))
      .toBeVisible();
    await expect.element(screen.getByText('5 organizations')).toBeVisible();
  });

  // Human check 4.2 found the refused name's message still under the
  // corrected name: a field's message belongs to the value it was given for.
  it('clears the name’s message once the name is changed', async () => {
    const screen = await openOrganizations();
    await screen.getByRole('button', { name: 'New organization' }).click();

    const form = screen.getByRole('dialog');
    await form.getByLabelText('Name').fill('Four!');
    await form.getByLabelText('Description').fill('A family of explorers.');
    await form.getByRole('button', { name: 'Create' }).click();
    const message = form.getByText('Letters, digits, spaces, _ and - only.');
    await expect.element(message).toBeVisible();

    await form.getByLabelText('Name').fill('Fantastic Four');

    await expect.element(message).not.toBeInTheDocument();
  });

  // Human check 4.2 found the second Create unclickable by its name: a name
  // refused before sending flicked antd's spinner on and off so fast that its
  // closing animation never ended, leaving a hidden icon that named the button
  // "loading Create" (logs/plan6-fix-probe-2.log). Nothing is sent, so the
  // spinner should never appear at all.
  it('shows no spinner for a name refused before sending', async () => {
    const screen = await openOrganizations();
    await screen.getByRole('button', { name: 'New organization' }).click();
    const form = screen.getByRole('dialog');
    await form.getByLabelText('Name').fill('Four!');
    await form.getByLabelText('Description').fill('A family of explorers.');

    // Watches the dialog for antd's spinner icon from the click on.
    let spinnerShown = false;
    const watcher = new MutationObserver(() => {
      if (document.querySelector('[role="dialog"] [aria-label="loading"]')) {
        spinnerShown = true;
      }
    });
    watcher.observe(document.body, { childList: true, subtree: true });
    await form.getByRole('button', { name: 'Create' }).click();
    await expect
      .element(form.getByText('Letters, digits, spaces, _ and - only.'))
      .toBeVisible();
    watcher.disconnect();

    expect(spinnerShown).toBe(false);
  });
});
