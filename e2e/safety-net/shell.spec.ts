// Safety net (plan 1, Step 5): the shell around the pages: where each
// address leads, the Admin menu and its access rule, and what happens when
// I'm not logged in (WFND.D4.DV.J4.A2).
import { expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A2' };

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

  test(
    'the user account gets a 403 on the admin sub-page',
    STORY,
    async ({ page }) => {
      await logIn(page, 'user');
      await page.goto('/admin/sub-page');

      // The address stays; the layout shows its 403 in place of the page.
      await expect(page).toHaveURL(/\/admin\/sub-page$/);
      // 抱歉，你无权访问该页面: "sorry, you have no access to this page".
      await expect(page.getByText('抱歉，你无权访问该页面')).toBeVisible(
        PAGE_LOAD,
      );
      await expect(
        page.getByText('This page can only be viewed by Admin'),
      ).toHaveCount(0);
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
      await expect(page).toHaveURL(/\/user\/login/, PAGE_LOAD);

      await page.goto('/welcome');

      // The login page, remembering where I was going.
      await expect(page).toHaveURL(
        /\/user\/login\?redirect=%2Fwelcome$/,
        PAGE_LOAD,
      );
      await expect(
        page.getByPlaceholder('Username: admin or user'),
      ).toBeVisible(PAGE_LOAD);
    },
  );
});
