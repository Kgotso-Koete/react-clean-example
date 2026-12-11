// Safety net (plan 1, Step 5): the two account pages (WFND.D4.DV.J4.A1).
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Account pages', () => {
  test('the account center shows my tags', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/account/center');

    await expect(page).toHaveURL(/\/account\/center$/);
    // 标签: "tags", the heading over the current user's tags.
    await expect(page.getByText('标签', { exact: true })).toBeVisible(
      PAGE_LOAD,
    );
    await expectNoErrorPage(page);
  });

  test(
    'the account settings show the notification settings',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/account/settings');

      await expect(page).toHaveURL(/\/account\/settings$/);
      // 新消息通知: "new message notifications", one of the settings' sections.
      await expect(page.getByText('新消息通知')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );
});
