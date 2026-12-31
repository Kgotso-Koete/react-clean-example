// Unit tests (FU) for the one place that keeps logged-out visitors out
// (plan 2, Step 5; Decision 5): every address but the three open ones needs a
// logged-in person.
//
// Story WFND.D4.DV.J4.A2: "not logged in, a page sends me to the login page".
// Umi's start-up showed an empty <div /> until it knew who was logged in
// (src/.umi/plugin-initialState/Provider.tsx), then sent a logged-out visit
// to the login page with the address it came from (getInitialState and the
// layout's onPageChange, in src/app.tsx), and on the open pages fetched no
// one. The address is read from the router, Umi's until plan 2's Step 7.
import { taggedIt } from '@root/tests/taggedIt';
import { beforeEach, describe, expect, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import RequireUser from './RequireUser';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

const mocks = vi.hoisted(() => ({
  location: { pathname: '/welcome', search: '', hash: '' },
  useCurrentUser: vi.fn(),
}));

// React Router's helpers since plan 2's Step 7 (Umi's before).
vi.mock('react-router', () => ({
  useLocation: () => mocks.location,
  // Shows where it would send the person, instead of going there.
  Navigate: ({ to, replace }: { to: string; replace?: boolean }) => (
    <p>
      sent to {to} {replace ? '(replacing the address)' : ''}
    </p>
  ),
  Outlet: () => <p>the page</p>,
}));

vi.mock('./currentUser', () => ({
  useCurrentUser: mocks.useCurrentUser,
}));

describe('RequireUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.location = { pathname: '/welcome', search: '', hash: '' };
  });

  it('shows the page to a logged-in person', async () => {
    mocks.useCurrentUser.mockReturnValue({
      currentUser: { name: 'Test User' },
      isPending: false,
    });

    const screen = await render(<RequireUser />);

    await expect.element(screen.getByText('the page')).toBeVisible();
  });

  it('sends a logged-out visit to the login page, remembering the address, in place of it', async () => {
    mocks.location = {
      pathname: '/admin/users',
      search: '?page=2',
      hash: '#section',
    };
    mocks.useCurrentUser.mockReturnValue({
      currentUser: undefined,
      isPending: false,
    });

    const screen = await render(<RequireUser />);

    await expect
      .element(
        screen.getByText(
          `sent to /user/login?redirect=${encodeURIComponent('/admin/users?page=2#section')} (replacing the address)`,
        ),
      )
      .toBeVisible();
    expect(screen.getByText('the page').elements()).toHaveLength(0);
  });

  it('shows nothing while it finds out who is logged in, as Umi did', async () => {
    mocks.useCurrentUser.mockReturnValue({
      currentUser: undefined,
      isPending: true,
    });

    const screen = await render(<RequireUser />);

    expect(screen.getByText('the page').elements()).toHaveLength(0);
    expect(screen.getByText(/sent to/).elements()).toHaveLength(0);
  });

  it('on the login page, asks for no one and shows it', async () => {
    mocks.location = { pathname: '/user/login', search: '', hash: '' };
    mocks.useCurrentUser.mockReturnValue({
      currentUser: undefined,
      isPending: true,
    });

    const screen = await render(<RequireUser />);

    await expect.element(screen.getByText('the page')).toBeVisible();
    // Asked with fetching switched off.
    expect(mocks.useCurrentUser).toHaveBeenCalledWith({ enabled: false });
  });
});
