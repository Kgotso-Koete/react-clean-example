// Integration tests (FI) for one organization's page (plan 6): the page with
// its real use cases and adapter, as the module's main/ wires it
// (OrganizationRoute), the API answered by the module's fake API in this
// test's browser. Logged in as user (peter-parker): a member of the
// Avengers, invited to (not yet in) the Justice League.
import { taggedIt } from '@root/tests/taggedIt';
import { LocaleProvider } from '@shared/i18n';
import { api } from '@shared/mocks/api';
import { csrfFakeApi } from '@shared/mocks/csrf';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterAll, beforeAll, beforeEach, describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import { organizationsFakeApi } from '../main/fakeApi';
import OrganizationRoute from '../main/OrganizationRoute';

// The accounts module's fake API answers the profile in the app; this module
// may not import it, so the test answers that one route itself.
const profileStandIn = api.get('/api/v1/account/profile/', () =>
  HttpResponse.json({
    username:
      JSON.parse(localStorage.getItem('fake-api:access') ?? '""') === 'admin'
        ? 'tony-stark'
        : 'peter-parker',
  }),
);

const worker = setupWorker(
  ...csrfFakeApi,
  profileStandIn,
  ...organizationsFakeApi,
);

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

const AVENGERS = 'a0000000-0000-4000-8000-000000000001';
const JUSTICE_LEAGUE = 'a0000000-0000-4000-8000-000000000005';

function openOrganization(id: string) {
  const router = createMemoryRouter(
    [
      { path: '/organizations/:id', element: <OrganizationRoute /> },
      { path: '/organizations', element: <p>my organizations</p> },
    ],
    { initialEntries: [`/organizations/${id}`] },
  );
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <LocaleProvider>
        <RouterProvider router={router} />
      </LocaleProvider>
    </QueryClientProvider>,
  );
}

describe("an organization's page", () => {
  const it = taggedIt('WORG.D3.OM.J3.A1', 'WORG.D5.OM.J4.A1');

  it('shows it, my role there, and who is in it, pending invitations marked', async () => {
    const screen = await openOrganization(AVENGERS);

    await expect
      .element(screen.getByRole('heading', { name: 'Avengers' }))
      .toBeVisible();
    await expect.element(screen.getByText('My role: Member')).toBeVisible();
    await expect.element(screen.getByText('3 members')).toBeVisible();
    await expect.element(screen.getByText('natasha-romanoff')).toBeVisible();
    await expect.element(screen.getByText(/^Pending, until/)).toBeVisible();
    await expect.element(screen.getByText('Expired')).toBeVisible();
  });
});

// Plan 6, Step 4. As admin (tony-stark), the Avengers' owner, unless a test
// says otherwise.
const asOwner = () =>
  localStorage.setItem('fake-api:access', JSON.stringify('admin'));
const button = (
  screen: Awaited<ReturnType<typeof openOrganization>>,
  name: string,
) => screen.getByRole('button', { name, exact: true });

describe('a member', () => {
  const it = taggedIt('WORG.D3.OM.J3.A6', 'WORG.D3.OM.J3.A4');

  it('is offered only Leave, on their own row; leaving takes them to their list', async () => {
    const screen = await openOrganization(AVENGERS);

    await expect
      .element(screen.getByRole('button', { name: 'Leave' }))
      .toBeVisible();
    await expect.element(button(screen, 'Invite')).not.toBeInTheDocument();
    await expect
      .element(screen.getByRole('button', { name: 'Remove natasha-romanoff' }))
      .not.toBeInTheDocument();

    await screen.getByRole('button', { name: 'Leave' }).click();
    await expect
      .element(screen.getByText(/need a new invitation to come back/))
      .toBeVisible();
    await button(screen, 'Leave the organization').click();
    await expect.element(screen.getByText('my organizations')).toBeVisible();
  });
});

describe('the owner', () => {
  const it = taggedIt(
    'WORG.D2.OM.J2.A1',
    'WORG.D3.OM.J3.A3',
    'WORG.D3.OM.J3.A5',
    'WORG.D1.OM.J1.A2',
  );

  it('invites someone, who shows as pending', async () => {
    asOwner();
    const screen = await openOrganization(AVENGERS);
    await button(screen, 'Invite').click();

    const form = screen.getByRole('dialog');
    await form.getByLabelText('Username').fill('miles-morales');
    await button(screen, 'Send invitation').click();

    await expect.element(screen.getByText('miles-morales')).toBeVisible();
  });

  it('removes a member, after confirming, and the count goes down', async () => {
    asOwner();
    const screen = await openOrganization(AVENGERS);
    await screen.getByRole('button', { name: 'Remove peter-parker' }).click();
    await button(screen, 'Remove').click();

    await expect.element(screen.getByText('2 members')).toBeVisible();
  });

  it('as the last owner, is told to make someone else an owner before leaving', async () => {
    asOwner();
    const screen = await openOrganization(AVENGERS);
    await screen.getByRole('button', { name: 'Leave' }).click();
    await button(screen, 'Leave the organization').click();

    await expect
      .element(screen.getByText('Make someone else an Owner first.'))
      .toBeVisible();
  });

  it('changes the description', async () => {
    asOwner();
    const screen = await openOrganization(AVENGERS);
    await button(screen, 'Edit').click();
    await screen
      .getByRole('dialog')
      .getByLabelText('Description')
      .fill('Assembled.');
    await button(screen, 'Save').click();

    await expect.element(screen.getByText('Assembled.')).toBeVisible();
  });
});

describe('deleting the organization', () => {
  const it = taggedIt('WORG.D1.OM.J1.A3');

  it('asks for its name, then takes me to my list', async () => {
    asOwner();
    const screen = await openOrganization(AVENGERS);
    await button(screen, 'Delete').click();

    const form = screen.getByRole('dialog');
    await expect.element(form.getByText(/can't be undone/)).toBeVisible();
    await form.getByLabelText('Type the organization’s name').fill('Avengers');
    await button(screen, 'Delete for good').click();

    await expect.element(screen.getByText('my organizations')).toBeVisible();
  });
});

describe('a role that changed meanwhile', () => {
  const it = taggedIt('WORG.D3.OM.J3.A6', 'WORG.D5.OM.J4.A1');

  it('says so readably, and the page follows my role as it now is', async () => {
    asOwner();
    const screen = await openOrganization(AVENGERS);
    await expect.element(button(screen, 'Invite')).toBeVisible();

    // My role changes behind the screen's back: the fake login is now
    // peter-parker, a member here.
    localStorage.setItem('fake-api:access', JSON.stringify('user'));
    await screen
      .getByRole('button', { name: 'Remove natasha-romanoff' })
      .click();
    await button(screen, 'Remove').click();

    await expect
      .element(screen.getByText("You don't have access to this."))
      .toBeVisible();
    await expect.element(button(screen, 'Invite')).not.toBeInTheDocument();
  });
});

describe('an organization I am not in', () => {
  const it = taggedIt('WORG.D1.US.J2.A1');

  it('looks as if it does not exist, even one I am invited to', async () => {
    const screen = await openOrganization(JUSTICE_LEAGUE);

    await expect
      .element(screen.getByText('Sorry, the page you visited does not exist.'))
      .toBeVisible();
    await expect
      .element(screen.getByText('Justice League'))
      .not.toBeInTheDocument();
  });
});
