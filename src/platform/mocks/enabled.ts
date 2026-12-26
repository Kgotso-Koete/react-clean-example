// When the fake API (MSW, Mock Service Worker) answers the app's requests
// (plan 2, Step 2; Decision 8).
//
// On only in development, as `npm start` runs the app (the developer's app
// and the test stack's), and off with `MOCK=none`, as `npm run dev` runs it,
// the same switch Umi's own fake API used. Never in a production build: there
// the app talks to the real backend, and MSW isn't even loaded (app.tsx
// imports it only when this says yes).

// The two settings it reads. app.tsx passes the build's values
// (process.env.NODE_ENV, and MOCK through config/config.ts's `define`).
type MockingSettings = {
  NODE_ENV?: string;
  MOCK?: string;
};

export function isMockingEnabled({ NODE_ENV, MOCK }: MockingSettings) {
  return NODE_ENV === 'development' && MOCK !== 'none';
}
