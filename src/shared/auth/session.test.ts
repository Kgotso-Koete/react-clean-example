// Unit tests (FU) for logging out through the session's port (plan 4, Step 5;
// P4-AD1): the header calls logOut(), and whoever provides the session
// (the accounts module, against the backend's DELETE /api/v1/account/logout/;
// upstream's fake log-out until then) does it, handed in at start-up, since
// shared code never imports a module.
//
// Story WACC.D1.US.J1.A1: I log out from the header.
import { taggedIt } from '@root/tests/taggedIt';
import { afterEach, describe, expect, vi } from 'vitest';
import {
  logOut,
  sessionEnded,
  setLogOut,
  setSessionEndedHandler,
} from './session';

const it = taggedIt('WACC.D1.US.J1.A1');

afterEach(() => {
  setLogOut(undefined);
});

describe('logOut', () => {
  it('logs out with the function handed in at start-up', async () => {
    const handedIn = vi.fn(async () => {});
    setLogOut(handedIn);

    await logOut();

    expect(handedIn).toHaveBeenCalledTimes(1);
  });

  it('fails, saying so, when none was handed in', async () => {
    await expect(logOut()).rejects.toThrow(
      'session: no log-out was handed in at start-up (setLogOut)',
    );
  });
});

// Plan 4, Step 6 (P4-AD6): the API client reports every 401 here, and the
// app's handler, handed in at start-up, decides what a 401 means: for
// someone logged in, their session has ended.
describe('sessionEnded', () => {
  const it = taggedIt('WACC.D1.US.J1.A2');

  afterEach(() => {
    setSessionEndedHandler(undefined);
  });

  it('tells the handler handed in at start-up', () => {
    const handler = vi.fn();
    setSessionEndedHandler(handler);

    sessionEnded();

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does nothing when none was handed in', () => {
    expect(() => sessionEnded()).not.toThrow();
  });
});
