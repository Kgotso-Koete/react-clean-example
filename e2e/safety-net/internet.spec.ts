// Safety net (plan 1, Step 5): the safety net itself never reaches the
// internet (WFND.D4.DV.J4.A3).
import { expect, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A3' };

test.describe('No internet', () => {
  test(
    'a request leaving the machine is blocked',
    STORY,
    async ({ context, page }) => {
      // The login page loads its background picture from Alibaba's servers
      // (mdn.alipayobjects.com; its fonts moved into the app, plan 2,
      // Decision 30). When the unlicensed pictures' own plan moves that
      // picture too, this test needs another outside request to watch.
      // Wait for a request to that host that fails with
      // the error the safety-net fixture's block gives
      // (route.abort('internetdisconnected')). A real network fault would
      // give another, such as ERR_NAME_NOT_RESOLVED, so only the block can
      // make this pass.
      //
      // Watched on the browser context, not the page (plan 2, Step 3): once
      // the fake API's service worker (MSW) controls the page, it makes the
      // page's outside requests itself. Playwright reports a service
      // worker's own requests on the context only
      // (https://playwright.dev/docs/service-workers, "Network Events and
      // Routing"), and the page then sees only that its request failed
      // (net::ERR_FAILED), not why.
      const blockedFontRequest = context.waitForEvent('requestfailed', {
        predicate: (request) =>
          new URL(request.url()).hostname === 'mdn.alipayobjects.com' &&
          request.failure()?.errorText === 'net::ERR_INTERNET_DISCONNECTED',
      });
      await page.goto('/user/login');
      const failed = await blockedFontRequest;

      expect(failed.failure()?.errorText).toBe(
        'net::ERR_INTERNET_DISCONNECTED',
      );
    },
  );
});
