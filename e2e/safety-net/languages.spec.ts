// Safety net (plan 2, Step 1): the languages, as Umi gives them today, pinned
// before plan 2 replaces Umi's language plugin with our own react-intl wrapper
// (its Step 6), so the swap can't change them unnoticed (WFND.D4.DV.J4.A2).
//
// What Umi does today, seen by running the app on 2026-12-18
// (logs/plan2-step1-scout.log):
//   - with no saved choice, the first language is the browser's own, matched
//     exactly: `en-US` gets English and `pt-BR` Portuguese, but a language the
//     app doesn't have, even `en-GB`, gets Chinese, Umi's default
//     (`locale.default: 'zh-CN'` in config/config.ts);
//   - switching language from the header changes the page's text at once,
//     without reloading the page, and remembers the choice across a reload.
// Plan 8 changes the default to English on purpose; this file changes with it.
import { expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A2' };

// The login page's username box, in the language the page is shown in.
const ENGLISH = 'Username: admin or user';
const CHINESE = '用户名: admin or user';
const PORTUGUESE = 'Usuário: admin or user';

// Each browser language, and the login page's language it gets today.
const FIRST_LANGUAGE: Array<[string, string]> = [
  ['en-US', ENGLISH],
  ['zh-CN', CHINESE],
  ['pt-BR', PORTUGUESE],
  // Languages the app doesn't have fall back to Chinese, en-GB included.
  ['en-GB', CHINESE],
  ['de-DE', CHINESE],
];

test.describe('The languages', () => {
  for (const [browserLanguage, placeholder] of FIRST_LANGUAGE) {
    // test.use gives every test in this block a browser that asks for this
    // language (navigator.language and the Accept-Language header).
    test.describe(`a browser asking for ${browserLanguage}`, () => {
      test.use({ locale: browserLanguage });

      test(
        'gets the login page in the language Umi picks today',
        STORY,
        async ({ page }) => {
          await page.goto('/user/login');

          await expect(page.getByPlaceholder(placeholder)).toBeVisible(
            PAGE_LOAD,
          );
        },
      );
    });
  }

  // Plan 2, Step 6: pinned on Umi before our languages replace its own. The
  // login page's language menu (Umi's SelectLang) reloads the page in the
  // chosen language, unlike the header's, which switches in place.
  test(
    "the login page's language menu switches the page to the chosen language, and keeps it",
    STORY,
    async ({ page }) => {
      await page.goto('/user/login');
      await expect(page.getByPlaceholder(ENGLISH)).toBeVisible(PAGE_LOAD);

      // The globe at the top right of the login page. Its menu opens on hover
      // and slides in; a click that lands while it is still moving misses, the
      // mouse leaves the globe and the menu closes. toPass() hovers and clicks
      // again until the click lands (each click given 5 s), so a slow machine
      // can't make the test flaky (v0.3.2). It changes nothing the test checks.
      // https://playwright.dev/docs/test-assertions#expecttopass
      await expect(async () => {
        await page.locator('[data-lang] span').first().hover();
        await page.getByText('简体中文').click({ timeout: 5_000 });
      }).toPass(PAGE_LOAD);

      await expect(page.getByPlaceholder(CHINESE)).toBeVisible(PAGE_LOAD);
      await page.reload();
      await expect(page.getByPlaceholder(CHINESE)).toBeVisible(PAGE_LOAD);
    },
  );

  test(
    "switching language from the header changes the page's text without a reload, and survives a reload",
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/welcome');
      await expect(page.getByRole('menuitem', { name: 'Welcome' })).toBeVisible(
        PAGE_LOAD,
      );

      // A mark on this page's window: a reload would wipe it.
      await page.evaluate(() => {
        (window as unknown as { notReloaded: boolean }).notReloaded = true;
      });
      // The globe button in the header; 语言切换 is its label, "switch language".
      // Hovered and clicked again until the click lands, as on the login page
      // above (v0.3.2).
      await expect(async () => {
        await page.getByRole('button', { name: '语言切换' }).hover();
        await page.getByText('简体中文').click({ timeout: 5_000 });
      }).toPass(PAGE_LOAD);

      // 欢迎: "welcome", the same menu item, now in Chinese.
      await expect(page.getByRole('menuitem', { name: '欢迎' })).toBeVisible();
      expect(
        await page.evaluate(
          () => (window as unknown as { notReloaded?: boolean }).notReloaded,
        ),
        'the page was not reloaded',
      ).toBe(true);

      await page.reload();

      await expect(page.getByRole('menuitem', { name: '欢迎' })).toBeVisible(
        PAGE_LOAD,
      );
    },
  );
});
