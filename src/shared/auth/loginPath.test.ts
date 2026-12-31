// Unit tests (FU) for which addresses need a logged-in person, and the login
// address a logged-out visit is sent to (plan 2, Step 5; Decision 5).
//
// Story WFND.D4.DV.J4.A2: the shell survives the swap ("not logged in, a page
// sends me to the login page"). Umi's start-up (getInitialState in
// src/app.tsx) fetched the logged-in person everywhere but three addresses,
// and sent a logged-out visit to the login page with the address it came
// from; upstream's src/app.test.tsx pinned it, and these carry it over.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import {
  addOpenPaths,
  isOpenPath,
  LOGIN_PATH,
  loginPath,
  loginRedirect,
  setLoginPath,
} from './loginPath';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

describe('isOpenPath', () => {
  it('lets the login, register and register-result pages open without a login, as Umi did', () => {
    expect(isOpenPath('/user/login')).toBe(true);
    expect(isOpenPath('/user/register')).toBe(true);
    expect(isOpenPath('/user/register-result')).toBe(true);
  });

  it('needs a login everywhere else, an unknown address under /user and / included', () => {
    expect(isOpenPath('/welcome')).toBe(false);
    expect(isOpenPath('/user/no-such-page')).toBe(false);
    expect(isOpenPath('/')).toBe(false);
  });
});

// Plan 4, Step 4: a module's page a visitor may open (its route marked
// `open`, such as the accounts module's /signup) is handed to the shell at
// start-up, which never imports a module.
describe('addOpenPaths', () => {
  const it = taggedIt('WACC.D1.VI.J1.A1');

  it('lets the addresses it is handed open without a login, and no others', () => {
    addOpenPaths(['/signup']);

    expect(isOpenPath('/signup')).toBe(true);
    expect(isOpenPath('/signup/more')).toBe(false);
    expect(isOpenPath('/me/profile')).toBe(false);
  });
});

describe('loginRedirect', () => {
  it('is the login page, remembering the address with its query and hash, encoded', () => {
    expect(LOGIN_PATH).toBe('/user/login');
    expect(
      loginRedirect({
        pathname: '/admin/users',
        search: '?page=2',
        hash: '#section',
      }),
    ).toBe(
      `/user/login?redirect=${encodeURIComponent('/admin/users?page=2#section')}`,
    );
  });
});

// Plan 4, Step 5 (P4-AD2): the login page a logged-out visit is sent to is the
// session's, handed in at start-up (the accounts module's /login), upstream's
// /user/login until then. Last in this file: it changes what the tests above
// read.
describe('setLoginPath', () => {
  const it = taggedIt('WACC.D1.VI.J2.A2');

  it('sends a logged-out visit to the login page it is handed, which is open', () => {
    setLoginPath('/login');

    expect(loginPath()).toBe('/login');
    expect(isOpenPath('/login')).toBe(true);
    expect(
      loginRedirect({ pathname: '/me/profile', search: '', hash: '' }),
    ).toBe('/login?redirect=%2Fme%2Fprofile');
  });
});
