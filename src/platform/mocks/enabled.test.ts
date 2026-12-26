// Unit tests (FU) for when the fake API (MSW) starts (plan 2, Step 2).
// Groundwork, not a user story: the fake API must never answer in a
// production build, where the app talks to the real backend; it serves the
// safety net's stories (WFND.D4.DV.J4.A1 and A2), whose pages need it.
import { describe, expect, it } from 'vitest';
import { isMockingEnabled } from './enabled';

describe('isMockingEnabled', () => {
  it('is on in development, as `npm start` runs the app', () => {
    expect(isMockingEnabled({ NODE_ENV: 'development' })).toBe(true);
  });

  it('is off in development with MOCK=none, as `npm run dev` runs the app', () => {
    expect(isMockingEnabled({ NODE_ENV: 'development', MOCK: 'none' })).toBe(
      false,
    );
  });

  it('is off in a production build, whatever MOCK says', () => {
    expect(isMockingEnabled({ NODE_ENV: 'production' })).toBe(false);
    expect(isMockingEnabled({ NODE_ENV: 'production', MOCK: 'yes' })).toBe(
      false,
    );
  });

  it('is off when the mode is unknown', () => {
    expect(isMockingEnabled({})).toBe(false);
  });
});
