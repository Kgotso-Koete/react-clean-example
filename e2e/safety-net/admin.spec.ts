// Safety net (plan 1, Step 5): the Admin section's page, as the fake API's
// admin, who may see it (WFND.D4.DV.J4.A1). What the `user` account sees
// there is in shell.spec.ts (WFND.D4.DV.J4.A2).
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Admin page', () => {
  test(
    'the admin sub-page shows its admin-only notice',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/admin/sub-page');

      await expect(page).toHaveURL(/\/admin\/sub-page$/);
      await expect(
        page.getByText('This page can only be viewed by Admin'),
      ).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );
});
