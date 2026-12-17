// Safety net (plan 1, Step 5): the two result pages (WFND.D4.DV.J4.A1).
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Result pages', () => {
  test(
    'the success result says the submission succeeded',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/result/success');

      await expect(page).toHaveURL(/\/result\/success$/);
      // 提交成功: "submitted successfully".
      await expect(page.getByText('提交成功')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test(
    'the fail result says the submission failed',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/result/fail');

      await expect(page).toHaveURL(/\/result\/fail$/);
      // 提交失败: "submission failed".
      await expect(page.getByText('提交失败')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );
});
