// The safety net's shared fixture and helpers (plan 1, Step 5): every
// end-to-end test (FE) in e2e/safety-net/ imports `test` and `expect` from
// here instead of from '@playwright/test'.
//
// The safety net pins what upstream's pages do today, so that replacing Umi
// (plan 2) can't break a page without a test going red (WFND.D4.DV.J4.A1).
// The tests use only what a person sees in the browser (URLs, text, roles),
// never Umi's code, so they stay valid when Umi is gone.
//
// Every test here automatically:
//   1. can't reach the internet (WFND.D4.DV.J4.A3): every request that leaves
//      the machine is blocked. Upstream's pages fetch fonts, logos and avatars
//      from Alibaba's servers; they work without them, and a page that truly
//      needs an outside service shows nothing and fails its test (decision of
//      2026-12-09 in docs/plans/1-docker-safety-net.md, Step 5). A test can
//      answer one outside address itself with a context.route() of its own,
//      which Playwright asks before this fixture's, since it was registered
//      later, as the chatbot test does. Not page.route(): since plan 2's
//      Step 2, the fake API's service worker makes the page's outside calls
//      itself, and page.route() never sees those.
//   2. fails if the page throws an uncaught error, even when the page still
//      shows its content: no page threw one when this was written.
//   3. gets 2 minutes instead of Playwright's 30 s, because the test stack's
//      dev server compiles each page on its first visit.
//
// Fixtures: https://playwright.dev/docs/test-fixtures
// Routing: https://playwright.dev/docs/network#handle-requests
import {
  type BrowserContext,
  test as base,
  expect,
  type Page,
} from '@playwright/test';

// The hosts that are this machine. The test stack's app answers at
// http://localhost:5173 (playwright.config.ts's baseURL).
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

// Blocks every request from this browser that leaves the machine. abort()
// fails it at once, as if offline, so nothing waits on a timeout. Exported for
// a test that opens a second browser of its own (plan 2, Step 2).
export async function blockInternet(context: BrowserContext) {
  await context.route('**/*', (route) => {
    const { hostname } = new URL(route.request().url());
    if (LOCAL_HOSTS.has(hostname)) return route.fallback();
    return route.abort('internetdisconnected');
  });
}

export const test = base.extend<{ safetyNet: undefined }>({
  safetyNet: [
    async ({ context, page }, use, testInfo) => {
      testInfo.setTimeout(120_000);

      // 1. Block every request that leaves the machine.
      await blockInternet(context);

      // 2. Collect uncaught errors thrown in the page.
      const pageErrors: string[] = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));

      await use(undefined);

      expect(pageErrors, 'uncaught errors thrown in the page').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

// How long to wait for a page's own content. The first visit to a page makes
// the dev server compile it ("Utoopack is compiling..."), which can take
// longer than Playwright's default 5 s.
export const PAGE_LOAD = { timeout: 60_000 };

// The fake API's two accounts (mock/user.ts), both with password ant.design.
export type FakeUser = 'admin' | 'user';

// Logs in as a person does: through the login page, with the fake API's
// accounts. Upstream's fake API remembers one login for the whole server, not
// one per browser, so every test logs in as whoever it needs at its own start,
// and Playwright runs one test at a time (--workers=1 in the Makefile).
export async function logIn(page: Page, username: FakeUser) {
  await page.goto('/user/login');
  await page
    .getByPlaceholder('Username: admin or user')
    .fill(username, PAGE_LOAD);
  await page.getByPlaceholder('Password: ant.design').fill('ant.design');
  await page.getByRole('button', { name: 'Login' }).click();
  // The login page sends a logged-in person on to the app; the fake API
  // answers after a 2 s delay.
  await expect(page).not.toHaveURL(/\/user\/login/, PAGE_LOAD);
}

// Checks that none of upstream's error pages is showing: 404, 500, and both
// forms of 403 (the exception page's, and the one the layout shows when an
// access rule says no).
export async function expectNoErrorPage(page: Page) {
  await expect(
    page.getByText(
      /Sorry, (the page you visited does not exist|something went wrong|you are not authorized)|抱歉，你无权访问该页面/,
    ),
  ).toHaveCount(0);
}
