// Safety net (plan 1, Step 5): the shell around the pages: where each
// address leads, the Admin menu and its access rule, and what happens when
// I'm not logged in (WFND.D4.DV.J4.A2). The settings drawer was added by
// plan 2, Step 1, and the two browsers' logins by its Step 2.
import { blockInternet, expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A2' };
const STORY_AND_LANGUAGE = { tag: ['@WFND.D4.DV.J4.A2', '@WADM.D4.US.J4.A2'] };

// Each section's bare address, and the page it redirects to today
// (config/routes.ts).
const REDIRECTS: Array<[string, RegExp]> = [
  ['/dashboard', /\/dashboard\/analysis$/],
  ['/form', /\/form\/basic-form$/],
  ['/list', /\/list\/table-list$/],
  ['/list/search', /\/list\/search\/articles$/],
  ['/profile', /\/profile\/basic$/],
  ['/result', /\/result\/success$/],
  ['/exception', /\/exception\/403$/],
  ['/account', /\/account\/center$/],
  ['/admin', /\/admin\/sub-page$/],
  ['/user', /\/user\/login$/],
];

test.describe('The shell around the pages', () => {
  test(
    'opening / logged in lands on the analysis dashboard',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/');

      await expect(page).toHaveURL(/\/dashboard\/analysis$/, PAGE_LOAD);
    },
  );

  test(
    "each section's bare address redirects as today",
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      for (const [from, to] of REDIRECTS) {
        await page.goto(from);
        // expect.soft: a wrong redirect is reported, and the rest still run,
        // so one run shows every redirect that changed.
        await expect.soft(page, `${from} redirects`).toHaveURL(to, PAGE_LOAD);
      }
    },
  );

  test('the admin sees the Admin menu item', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/welcome');

    await expect(page.getByRole('menuitem', { name: 'Admin' })).toBeVisible(
      PAGE_LOAD,
    );
  });

  test(
    'the user account does not see the Admin menu item',
    STORY,
    async ({ page }) => {
      await logIn(page, 'user');
      await page.goto('/welcome');

      // The menu has loaded (Dashboard is in it) before checking Admin isn't,
      // so the check can't pass merely because the menu isn't drawn yet.
      await expect(
        page.getByRole('menuitem', { name: 'Dashboard' }),
      ).toBeVisible(PAGE_LOAD);
      await expect(page.getByRole('menuitem', { name: 'Admin' })).toHaveCount(
        0,
      );
    },
  );

  // Also WADM.D4.US.J4.A2: a page my role can't open says so plainly, in my
  // language (plan 2, Decision 12).
  test(
    'the user account gets a 403 on the admin sub-page, in its language',
    STORY_AND_LANGUAGE,
    async ({ page }) => {
      await logIn(page, 'user');
      await page.goto('/admin/sub-page');

      // The address stays; the layout shows its 403 in place of the page.
      await expect(page).toHaveURL(/\/admin\/sub-page$/);
      // In English, the browser's language here (playwright.config.ts).
      // Until plan 2's Step 4, Umi's layout showed it in Chinese whatever the
      // language, 抱歉，你无权访问该页面; this test then expected that text.
      // The one safety-net change plan 2 makes on purpose (Decision 12).
      await expect(
        page.getByText('Sorry, you are not authorized to access this page.'),
      ).toBeVisible(PAGE_LOAD);
      await expect(page.getByText('抱歉，你无权访问该页面')).toHaveCount(0);
      await expect(
        page.getByText('This page can only be viewed by Admin'),
      ).toHaveCount(0);
    },
  );

  test(
    'two browsers logged in as different people each stay who they are',
    STORY,
    async ({ page, browser, baseURL }) => {
      // Umi's fake API remembers one login for the whole server, so the second
      // login used to replace the first. MSW's fake API keeps the login in
      // each browser (plan 2, Decision 21), so each keeps its own. This is
      // what lets the end-to-end tests run in parallel.
      const otherContext = await browser.newContext({ baseURL });
      await blockInternet(otherContext);
      const otherPage = await otherContext.newPage();

      await logIn(page, 'admin');
      await logIn(otherPage, 'user');

      // The first browser is still the admin: it sees the Admin menu item.
      await page.goto('/welcome');
      await expect(page.getByRole('menuitem', { name: 'Admin' })).toBeVisible(
        PAGE_LOAD,
      );
      // The second is still the user: the menu has loaded, without Admin.
      await otherPage.goto('/welcome');
      await expect(
        otherPage.getByRole('menuitem', { name: 'Dashboard' }),
      ).toBeVisible(PAGE_LOAD);
      await expect(
        otherPage.getByRole('menuitem', { name: 'Admin' }),
      ).toHaveCount(0);

      await otherContext.close();
    },
  );

  test(
    "the avatar menu's theme settings open the settings drawer, which changes the layout",
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/welcome');
      // The layout starts as upstream's defaultSettings say: `layout: 'mix'`
      // (config/defaultSettings.ts). The layout's classes are ProLayout's
      // own, not Umi's, and ProLayout stays after plan 2 (its Decision 4).
      const layout = page.locator('.ant-pro-layout');
      await expect(layout).toHaveClass(/ant-pro-layout-mix/, PAGE_LOAD);

      await page.getByText('ProUser').hover(PAGE_LOAD);
      // 主题设置: "theme settings".
      await page.getByText('主题设置').click();

      const drawer = page
        .getByRole('dialog')
        .filter({ hasText: 'Page style setting' });
      await expect(drawer).toBeVisible();

      // The second picture under "Navigation Mode": the menu at the side.
      await drawer
        .locator('.ant-pro-setting-drawer-block-checkbox-item-side')
        .click();

      await expect(layout).toHaveClass(/ant-pro-layout-side/);
    },
  );

  test(
    'a logged-out visit to a page goes to the login page',
    STORY,
    async ({ page }) => {
      // Log in, then out, as a person does: through the menu under the avatar
      // in the header, labelled ProUser (avatarProps.title in src/app.tsx).
      await logIn(page, 'admin');
      await page.goto('/welcome');
      await page.getByText('ProUser').hover(PAGE_LOAD);
      // 退出登录: "log out".
      await page.getByText('退出登录').click();
      // Since plan 4's Step 5 the app's login page is the accounts module's,
      // /login (its P4-AD2; WACC.D1.VI.J2.A2), where upstream's /user/login
      // was: changed on purpose. Upstream's page still logs in (logIn above).
      await expect(page).toHaveURL(/\/login/, PAGE_LOAD);

      await page.goto('/welcome');

      // The login page, remembering where I was going.
      await expect(page).toHaveURL(/\/login\?redirect=%2Fwelcome$/, PAGE_LOAD);
      await expect(page.getByLabel('Username or email')).toBeVisible(PAGE_LOAD);
    },
  );
});
