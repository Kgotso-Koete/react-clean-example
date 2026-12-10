// Safety net (plan 1, Step 5): the three form pages (WFND.D4.DV.J4.A1).
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Form pages', () => {
  test('the basic form shows its description', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/form/basic-form');

    await expect(page).toHaveURL(/\/form\/basic-form$/);
    // "A form page collects or checks information from the user": the page's
    // own description, under its title.
    await expect(
      page.getByText('表单页用于向用户收集或验证信息', { exact: false }),
    ).toBeVisible(PAGE_LOAD);
    await expectNoErrorPage(page);
  });

  test('the step form shows its first step', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/form/step-form');

    await expect(page).toHaveURL(/\/form\/step-form$/);
    // 填写转账信息: "fill in the transfer details", step 1 of 3.
    await expect(page.getByText('填写转账信息')).toBeVisible(PAGE_LOAD);
    await expectNoErrorPage(page);
  });

  test(
    'the advanced form shows its warehouse section',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/form/advanced-form');

      await expect(page).toHaveURL(/\/form\/advanced-form$/);
      // 仓库管理: "warehouse management", the form's first card. exact, because
      // the card's "warehouse manager" field (仓库管理员) contains it too.
      await expect(page.getByText('仓库管理', { exact: true })).toBeVisible(
        PAGE_LOAD,
      );
      await expectNoErrorPage(page);
    },
  );
});
