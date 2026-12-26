// Safety net (plan 1, Step 5): the three exception pages, and an unknown
// address inside the app's layout (WFND.D4.DV.J4.A1). These pages are error
// pages on purpose, so each checks its own message instead of
// expectNoErrorPage.
import { expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };
// Also WADM.D4.US.J4.A2: a page my role can't open says so in my language.
const STORY_AND_LANGUAGE = { tag: ['@WFND.D4.DV.J4.A1', '@WADM.D4.US.J4.A2'] };

test.describe('Exception pages', () => {
  test('the 403 page says I am not authorized', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/exception/403');

    await expect(page).toHaveURL(/\/exception\/403$/);
    await expect(
      page.getByText('Sorry, you are not authorized to access this page.'),
    ).toBeVisible(PAGE_LOAD);
  });

  // Plan 2, Step 4 (Decision 12; WADM.D4.US.J4.A2, a page my role can't open
  // says so in my language): the 403 page takes its sentence from the
  // selected language, the same message as the layout's own 403. Until then
  // it was hard-coded in English.
  test(
    'the 403 page says it in Chinese once Chinese is chosen',
    STORY_AND_LANGUAGE,
    async ({ page }) => {
      // Logged in in English (the safety net's logIn fills the English form),
      // then Chinese chosen from the header, as a person would.
      await logIn(page, 'admin');
      await page.goto('/welcome');
      // The globe button; 语言切换 is its label, "switch language".
      await page.getByRole('button', { name: '语言切换' }).hover(PAGE_LOAD);
      await page.getByText('简体中文').click();
      // 欢迎: "welcome", the menu now in Chinese.
      await expect(page.getByRole('menuitem', { name: '欢迎' })).toBeVisible();

      await page.goto('/exception/403');

      // 抱歉，你无权访问该页面: "sorry, you have no access to this page".
      await expect(page.getByText('抱歉，你无权访问该页面')).toBeVisible(
        PAGE_LOAD,
      );
    },
  );

  test('the 404 page says the page does not exist', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/exception/404');

    await expect(page).toHaveURL(/\/exception\/404$/);
    await expect(
      page.getByText('Sorry, the page you visited does not exist.'),
    ).toBeVisible(PAGE_LOAD);
  });

  test('the 500 page says something went wrong', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/exception/500');

    await expect(page).toHaveURL(/\/exception\/500$/);
    await expect(page.getByText('Sorry, something went wrong.')).toBeVisible(
      PAGE_LOAD,
    );
  });

  test(
    'an unknown address in the app shows the not-found page',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/no-such-page');

      await expect(page).toHaveURL(/\/no-such-page$/);
      await expect(
        page.getByText('Sorry, the page you visited does not exist.'),
      ).toBeVisible(PAGE_LOAD);
    },
  );
});
