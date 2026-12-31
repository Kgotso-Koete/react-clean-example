// Safety net (plan 2, Step 1): each page's title in the browser tab, pinned
// before plan 2 replaces Umi's layout and router, which set it today
// (WFND.D4.DV.J4.A1). Seen by running the app on 2026-12-18
// (logs/plan2-step1-scout-2.log): "<page's menu name> - Ant Design Pro", in the
// page's language, and just "Ant Design Pro" where a page has no menu name.
import { expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

const SUFFIX = ' - Ant Design Pro';

// Each page inside the layout, and its title today, in English.
const TITLES: Array<[string, string]> = [
  ['/welcome', `Welcome${SUFFIX}`],
  ['/admin/sub-page', `Sub-Page${SUFFIX}`],
  ['/dashboard/analysis', `Analysis${SUFFIX}`],
  ['/dashboard/monitor', `Monitor${SUFFIX}`],
  ['/dashboard/workplace', `Workplace${SUFFIX}`],
  ['/form/basic-form', `Basic Form${SUFFIX}`],
  ['/form/step-form', `Step Form${SUFFIX}`],
  ['/form/advanced-form', `Advanced Form${SUFFIX}`],
  ['/list/search/articles', `Search List(articles)${SUFFIX}`],
  ['/list/search/projects', `Search List(projects)${SUFFIX}`],
  ['/list/search/applications', `Search List(applications)${SUFFIX}`],
  ['/list/table-list', `Search Table${SUFFIX}`],
  ['/list/basic-list', `Basic List${SUFFIX}`],
  ['/list/card-list', `Card List${SUFFIX}`],
  ['/profile/basic', `Basic Profile${SUFFIX}`],
  ['/profile/advanced', `Advanced Profile${SUFFIX}`],
  ['/result/success', `Success${SUFFIX}`],
  ['/result/fail', `Fail${SUFFIX}`],
  ['/exception/403', `403${SUFFIX}`],
  ['/exception/404', `404${SUFFIX}`],
  ['/exception/500', `500${SUFFIX}`],
  ['/account/center', `Account Center${SUFFIX}`],
  ['/account/settings', `Account Settings${SUFFIX}`],
  ['/chatbot', `AI Assistant${SUFFIX}`],
  // An address no route matches: the not-found page, with no menu name.
  ['/no-such-page', 'Ant Design Pro'],
];

// The pages outside the layout, shown before logging in.
const LOGGED_OUT_TITLES: Array<[string, string]> = [
  ['/user/login', `Login${SUFFIX}`],
  ['/user/register', 'Ant Design Pro'],
  ['/user/register-result', 'Ant Design Pro'],
];

test.describe("Each page's title in the browser tab", () => {
  test('the pages before logging in', STORY, async ({ page }) => {
    for (const [path, title] of LOGGED_OUT_TITLES) {
      await page.goto(path);
      // expect.soft: a wrong title is reported, and the rest still run, so
      // one run shows every title that changed. toHaveTitle waits for it,
      // since the title is set once the page has loaded.
      await expect.soft(page, path).toHaveTitle(title, PAGE_LOAD);
    }
  });

  test('the pages inside the layout', STORY, async ({ page }) => {
    // Every page in one test, each compiled by the dev server on its first
    // visit: alone it takes close to the safety net's 2 minutes, and it ran
    // out of them once, in plan 4's Step 5 (its P4-AD9). Four minutes for
    // this test only; what it checks is unchanged.
    test.setTimeout(240_000);
    await logIn(page, 'admin');
    for (const [path, title] of TITLES) {
      await page.goto(path);
      await expect.soft(page, path).toHaveTitle(title, PAGE_LOAD);
    }
  });
});
