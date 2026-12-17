// Safety net (plan 1, Step 5): the six list pages (WFND.D4.DV.J4.A1).
//
// The three search lists share a parent page, which draws their title, tabs
// and search box; so each of them is checked by something its own child page
// draws, which would be missing if only the parent rendered.
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('List pages', () => {
  test(
    'the articles search list shows its "only mine" filter',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/list/search/articles');

      await expect(page).toHaveURL(/\/list\/search\/articles$/);
      // 只看自己的: "only mine", a filter only the articles list has.
      await expect(page.getByText('只看自己的')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test(
    'the projects search list shows its project cards',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/list/search/projects');

      await expect(page).toHaveURL(/\/list\/search\/projects$/);
      await expect(
        page.getByRole('main').getByText('Search List(projects)').last(),
      ).toBeVisible(PAGE_LOAD);
      // The first project card's description, from the fake API: "something
      // inside, which they can't reach or touch".
      await expect(
        page.getByText('那是一种内在的东西', { exact: false }).first(),
      ).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test(
    'the applications search list shows its user counts',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/list/search/applications');

      await expect(page).toHaveURL(/\/list\/search\/applications$/);
      // 新增用户: "new users", on every application card.
      await expect(page.getByText('新增用户').first()).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test('the search table shows its rules table', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/list/table-list');

    await expect(page).toHaveURL(/\/list\/table-list$/);
    await expect(
      page.getByRole('columnheader', { name: 'Number of Service Calls' }),
    ).toBeVisible(PAGE_LOAD);
    await expectNoErrorPage(page);
  });

  test('the basic list shows its task summary', STORY, async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/list/basic-list');

    await expect(page).toHaveURL(/\/list\/basic-list$/);
    // 本周任务平均处理时间: "this week's average task time".
    await expect(page.getByText('本周任务平均处理时间')).toBeVisible(PAGE_LOAD);
    await expectNoErrorPage(page);
  });

  test(
    'the card list shows its "new product" card',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/list/card-list');

      await expect(page).toHaveURL(/\/list\/card-list$/);
      // 新增产品: "new product", the list's first card.
      await expect(page.getByText('新增产品')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );
});
