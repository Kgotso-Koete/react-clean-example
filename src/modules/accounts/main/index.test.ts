// Unit tests (FU) for the accounts module's declaration (plan 3, Step 7):
// only its wiring, its name, its route and menu entry, since its pages,
// rules and answers have tests of their own (AGENTS.md Clause 8.4: only the
// registry wiring is tested). That it's listed is src/main/modules.test.ts's
// to check: a module never imports src/main/.
//
// Stories:
// - WMOD.D1.DV.J1.A2: one entry wires it in: its page, its menu item, its
//   translations and its fake API answers.
// - WACC.D2.US.J2.A1: my profile is reachable from the menu.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { accountsFakeApi } from './fakeApi';
import { accounts } from './index';

const it = taggedIt('WMOD.D1.DV.J1.A2', 'WACC.D2.US.J2.A1');

describe('the accounts module', () => {
  it('is named accounts, and needs no other module', () => {
    expect(accounts.name).toBe('accounts');
    expect(accounts.needs).toEqual([]);
  });

  it('gives the profile page at /me/profile, a menu item named my-profile', () => {
    expect(accounts.routes).toContainEqual(
      expect.objectContaining({
        path: '/me/profile',
        name: 'my-profile',
        icon: 'user',
        page: expect.any(Function),
      }),
    );
  });

  // Plan 4, Step 4 (WACC.D1.VI.J1.A1): the sign-up page, outside the layout,
  // in no menu, and open to a visitor who isn't logged in.
  it('gives the sign-up page at /signup, outside the layout and open to visitors', () => {
    expect(accounts.routes).toContainEqual(
      expect.objectContaining({
        path: '/signup',
        layout: false,
        open: true,
        page: expect.any(Function),
      }),
    );
  });

  it("gives the menu item's title and the page's texts in English", () => {
    expect(accounts.messages['en-US']['menu.my-profile']).toBe('My profile');
  });

  // Plan 4, Step 5 (P4-AD1, P4-AD2; WACC.D1.VI.J2.A1, A2): the log-in page,
  // and the app's session: who is logged in, logging out, and the login page
  // a logged-out visit is sent to.
  it('gives the log-in page at /login, outside the layout and open to visitors', () => {
    expect(accounts.routes).toContainEqual(
      expect.objectContaining({ path: '/login', layout: false, open: true }),
    );
  });

  // Plan 4, Step 7 (WACC.D2.US.J3.A1): changing the password, in the layout,
  // a menu item named my-password.
  it('gives the password page at /me/password, a menu item named my-password', () => {
    expect(accounts.routes).toContainEqual(
      expect.objectContaining({ path: '/me/password', name: 'my-password' }),
    );
  });

  it("provides the app's session, its login page at /login", () => {
    expect(accounts.session).toEqual({
      currentUser: expect.any(Function),
      logOut: expect.any(Function),
      loginPath: '/login',
    });
  });

  it('gives its fake API answers', () => {
    expect(accounts.fakeApi).toBe(accountsFakeApi);
  });
});
