// Starts the fake API inside the browser (plan 2, Step 2; Decision 8).
//
// MSW (Mock Service Worker) installs a small script, public/mockServiceWorker.js
// (written by `msw init public`, never by hand), that sees every request the
// page makes. A request one of our handlers matches is answered by it, inside
// the browser; anything else goes on to the network as usual, without a
// warning (`onUnhandledFrame: 'bypass'`, MSW 3's name for MSW 2's
// `onUnhandledRequest`, msw/src/core/shared-options.ts), where the safety
// net's end-to-end tests block anything leaving the machine.
// https://mswjs.io/docs/integrations/browser
import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export async function startFakeApi() {
  const worker = setupWorker(...handlers);
  // Resolves once the worker is ready, so the app's first request (the
  // logged-in person) is already answered by the fake API.
  await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
}
