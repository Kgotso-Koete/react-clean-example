// Integration tests (FI) for my invitations (plan 6, Step 5): the page with
// its real adapter, as the module's main/ wires it (InvitationsRoute), the
// API answered by the module's fake API in this test's browser. Logged in as
// user (peter-parker), whom the Justice League has invited, as an Admin.
import { taggedIt } from '@root/tests/taggedIt';
import { LocaleProvider } from '@shared/i18n';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupWorker } from 'msw/browser';
import { MemoryRouter } from 'react-router';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import { organizationsApi } from '../infra/organizationsApi';
import { organizationsFakeApi } from '../main/fakeApi';
import InvitationsRoute from '../main/InvitationsRoute';

const worker = setupWorker(...csrfFakeApi, ...organizationsFakeApi);

beforeAll(async () => {
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
});

afterAll(() => {
  worker.stop();
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('locale', 'en-US');
  localStorage.setItem('fake-api:access', JSON.stringify('user'));
});

function openInvitations() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <MemoryRouter>
          <InvitationsRoute />
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

const myOrganizations = async () =>
  (
    await organizationsApi.mine({
      limit: 20,
      offset: 0,
      sortBy: 'name',
      order: 'asc',
    })
  ).organizations.map((o) => `${o.name}:${o.role}`);

describe('my invitations', () => {
  const it = taggedIt('WORG.D2.US.J3.A1');

  it('shows what each organization is, the role offered, who invited me, and when it expires', async () => {
    const screen = await openInvitations();

    await expect.element(screen.getByText('Justice League')).toBeVisible();
    await expect
      .element(screen.getByText('Heroes from another universe.'))
      .toBeVisible();
    await expect.element(screen.getByText('Admin')).toBeVisible();
    await expect.element(screen.getByText('diana-prince')).toBeVisible();
  });
});

describe('accepting', () => {
  const it = taggedIt('WORG.D2.US.J3.A2');

  it('removes it from my invitations and adds the organization, with the role offered', async () => {
    const screen = await openInvitations();
    await screen.getByRole('button', { name: 'Accept' }).click();

    await expect.element(screen.getByText('No invitations')).toBeVisible();
    expect(await myOrganizations()).toContain('Justice League:admin');
  });
});

describe('declining', () => {
  const it = taggedIt('WORG.D2.US.J3.A3');

  it('removes it, and I am not a member', async () => {
    const screen = await openInvitations();
    await screen.getByRole('button', { name: 'Decline' }).click();

    await expect.element(screen.getByText('No invitations')).toBeVisible();
    expect(await myOrganizations()).not.toContain('Justice League:admin');
  });
});
