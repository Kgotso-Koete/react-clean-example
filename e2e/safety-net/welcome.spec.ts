// Safety net (plan 1, Step 5): the Welcome page (WFND.D4.DV.J4.A1).
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Welcome page', () => {
  test('the welcome page shows its greeting', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/welcome');

    await expect(page).toHaveURL(/\/welcome$/);
    await expect(page.getByText('Welcome to Ant Design Pro V6')).toBeVisible(
      PAGE_LOAD,
    );
    await expectNoErrorPage(page);
  });
});
