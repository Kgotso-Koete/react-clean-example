// Safety net (plan 1, Step 5): the three dashboard pages, each opened by its
// URL after logging in, showing something only that page renders, and no
// error page (WFND.D4.DV.J4.A1).
//
// Each test carries its story with Playwright's tag option, on the test
// itself: Biome's Playwright rules don't accept the tag on test.describe.
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Dashboard pages', () => {
  test(
    'the analysis dashboard shows its store sales ranking',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/dashboard/analysis');

      await expect(page).toHaveURL(/\/dashboard\/analysis$/);
      // 门店销售额排名: "store sales ranking", a card on this page only.
      await expect(page.getByText('门店销售额排名')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test(
    'the monitor dashboard shows its live trading card',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/dashboard/monitor');

      await expect(page).toHaveURL(/\/dashboard\/monitor$/);
      // 活动实时交易情况: "live trading of the campaign".
      await expect(page.getByText('活动实时交易情况')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test(
    'the workplace dashboard shows its projects in progress',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/dashboard/workplace');

      await expect(page).toHaveURL(/\/dashboard\/workplace$/);
      // 进行中的项目: "projects in progress".
      await expect(page.getByText('进行中的项目')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );
});
