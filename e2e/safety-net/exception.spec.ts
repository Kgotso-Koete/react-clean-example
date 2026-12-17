// Safety net (plan 1, Step 5): the three exception pages, and an unknown
// address inside the app's layout (WFND.D4.DV.J4.A1). These pages are error
// pages on purpose, so each checks its own message instead of
// expectNoErrorPage.
import { expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Exception pages', () => {
  test('the 403 page says I am not authorized', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/exception/403');

    await expect(page).toHaveURL(/\/exception\/403$/);
    await expect(
      page.getByText('Sorry, you are not authorized to access this page.'),
    ).toBeVisible(PAGE_LOAD);
  });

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
