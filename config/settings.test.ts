// Tests (FU), in Node, for the settings loader (plan 3, Step 6; AGENTS.md
// Clause 8.3(b)): the one place that turns the environment into the values
// the app is built with (vite.config.ts and vitest.config.ts both use it),
// proving a setting really reaches the app. Where this test lives was the
// fifth item of plan 3's "The test set-up this plan owns": beside the loader,
// in the `architecture` group, which runs in Node as the loader does.
//
// Story WMOD.D2.DV.J2.A1: DISPLAY_DEMO_PAGES=false hides the demo pages, and
// with it missing the app behaves as today. The app's own reading of the
// value is tested in src/main/demoPages.test.ts.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { apiProxy, appDefines } from './settings';

const it = taggedIt('WMOD.D2.DV.J2.A1');

describe('appDefines', () => {
  it('passes DISPLAY_DEMO_PAGES to the app as it is set', () => {
    expect(
      appDefines({ DISPLAY_DEMO_PAGES: 'false' })[
        'process.env.DISPLAY_DEMO_PAGES'
      ],
    ).toBe('"false"');
  });

  it('passes a missing DISPLAY_DEMO_PAGES as empty, which the app reads as on', () => {
    expect(appDefines({})['process.env.DISPLAY_DEMO_PAGES']).toBe('""');
  });

  it("passes API_URL as before, the API's address", () => {
    expect(
      appDefines({ API_URL: 'https://api.example.com' })['process.env.API_URL'],
    ).toBe('"https://api.example.com"');
    expect(appDefines({})['process.env.API_URL']).toBe('""');
  });
});

// Story WSEC.D2.AT.J2.A4: the app reaches the API at its own address (plan 2,
// Decision 18). In development the fake API answers in its place unless
// MOCK=none, which .secrets sets to try the app against a running backend at
// API_URL. src/shared/mocks/enabled.ts reads the value; this proves it
// reaches the app.
describe('appDefines, the fake API switch', () => {
  const it = taggedIt('WSEC.D2.AT.J2.A4');

  it('passes MOCK to the app as it is set', () => {
    expect(appDefines({ MOCK: 'none' })['process.env.MOCK']).toBe('"none"');
  });

  it('passes a missing MOCK as empty, which leaves the fake API on in development', () => {
    expect(appDefines({})['process.env.MOCK']).toBe('""');
  });
});

// The dev-only proxy (2026-12-31): with API_PROXY_TARGET set, Vite's dev
// server passes the app's /api requests on to the backend, so the browser
// talks to one address and needs no CORS from the backend. vite.config.ts
// hands this to `server.proxy`.
describe('apiProxy, the dev server passing /api on to the backend', () => {
  const it = taggedIt('WSEC.D2.AT.J2.A4');

  it('passes /api on to API_PROXY_TARGET, as the backend’s own host', () => {
    expect(
      apiProxy({ API_PROXY_TARGET: 'http://fastapi-clean-example-app-1:8000' }),
    ).toEqual({
      '/api': {
        target: 'http://fastapi-clean-example-app-1:8000',
        changeOrigin: true,
      },
    });
  });

  it('sets up no proxy when API_PROXY_TARGET is missing or empty', () => {
    expect(apiProxy({})).toBeUndefined();
    expect(apiProxy({ API_PROXY_TARGET: '' })).toBeUndefined();
  });
});
