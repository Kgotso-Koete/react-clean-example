// Unit tests (FU) for which addresses need a logged-in person, and the login
// address a logged-out visit is sent to (plan 2, Step 5; Decision 5).
//
// Story WFND.D4.DV.J4.A2: the shell survives the swap ("not logged in, a page
// sends me to the login page"). Umi's start-up (getInitialState in
// src/app.tsx) fetched the logged-in person everywhere but three addresses,
// and sent a logged-out visit to the login page with the address it came
// from; upstream's src/app.test.tsx pinned it, and these carry it over.
import { describe, expect, it } from 'vitest';
import { isOpenPath, LOGIN_PATH, loginRedirect } from './loginPath';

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
