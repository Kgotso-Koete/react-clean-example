// Safety net (plan 1, Step 5): the two profile pages (WFND.D4.DV.J4.A1).
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Profile pages', () => {
  test(
    'the basic profile shows its returned goods',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/profile/basic');

      await expect(page).toHaveURL(/\/profile\/basic$/);
      // 退货商品: "returned goods", the order's table.
      await expect(page.getByText('退货商品')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test(
    'the advanced profile shows its call history',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/profile/advanced');

      await expect(page).toHaveURL(/\/profile\/advanced$/);
      // 用户近半年来电记录: "the user's calls in the last six months".
      await expect(page.getByText('用户近半年来电记录')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );
});
