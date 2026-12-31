// The settings the app reads as process.env.X, turned from the environment
// into the values written into the app when it's built (plan 3, Step 6):
// Vite's and Vitest's `define` (vite.config.ts, vitest.config.ts) both use
// this one function, so a setting reaches the app and its tests the same way,
// and config/settings.test.ts proves it (AGENTS.md Clause 8.3(b)).
//
// An unset setting becomes '', and the app's own default applies
// (AGENTS.md Clause 7.9):
// - API_URL: the API's address (plan 2, Decision 22); '' is the backend's
//   local address, http://localhost:8000.
// - DISPLAY_DEMO_PAGES: 'false' hides upstream's demo pages (plan 3,
//   Decision 11; WMOD.D2.DV.J2.A1); '' or anything else shows them, as
//   before. docker-compose.yml passes it from .env.
// - MOCK: 'none' turns the fake API off in development, so the app talks to
//   the backend at API_URL (src/shared/mocks/enabled.ts); '' leaves it on. A
//   production build never has the fake API, whatever MOCK says.
//   docker-compose.yml passes it, and API_URL, from .env.
//
// Vite's define: https://vite.dev/config/shared-options#define
export function appDefines(env: Record<string, string | undefined>) {
  return {
    'process.env.API_URL': JSON.stringify(env.API_URL ?? ''),
    'process.env.DISPLAY_DEMO_PAGES': JSON.stringify(
      env.DISPLAY_DEMO_PAGES ?? '',
    ),
    'process.env.MOCK': JSON.stringify(env.MOCK ?? ''),
  };
}

// The dev-only proxy (2026-12-31): API_PROXY_TARGET set, Vite's dev server
// passes every /api request on to the backend at that address, so the browser
// talks to the app's own address only and needs no CORS from the backend.
// changeOrigin sends the backend its own host name, as a direct request
// would. Empty: no proxy, as before. Only the dev server reads it; a
// production build (Vercel, for example) calls API_URL directly.
// Vite's server.proxy: https://vite.dev/config/server-options#server-proxy
export function apiProxy(env: Record<string, string | undefined>) {
  const target = env.API_PROXY_TARGET;
  if (!target) return undefined;
  return { '/api': { target, changeOrigin: true } };
}
