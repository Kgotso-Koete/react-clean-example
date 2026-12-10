// Safety net (plan 1, Step 5): the pages under /user, outside the app's layout
// (WFND.D4.DV.J4.A1). Logged out, the app lets only the login, register and
// register-result pages through (src/app.tsx); any other address goes to the
// login page, so the unknown-address test logs in first.
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A1' };

test.describe('Pages before login', () => {
  test('the login page shows its form', STORY, async ({ page }) => {
    await page.goto('/user/login');

    await expect(page).toHaveURL(/\/user\/login$/);
    await expect(page.getByPlaceholder('Username: admin or user')).toBeVisible(
      PAGE_LOAD,
    );
    await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
    await expectNoErrorPage(page);
  });

  test('the register page shows its form', STORY, async ({ page }) => {
    await page.goto('/user/register');

    await expect(page).toHaveURL(/\/user\/register$/);
    // 使用已有账户登录: "log in with an existing account", the form's link.
    await expect(page.getByText('使用已有账户登录')).toBeVisible(PAGE_LOAD);
    await expectNoErrorPage(page);
  });

  test(
    'the register result page says the account was created',
    STORY,
    async ({ page }) => {
      await page.goto('/user/register-result');

      await expect(page).toHaveURL(/\/user\/register-result$/);
      // 注册成功: "registered successfully".
      await expect(page.getByText('注册成功')).toBeVisible(PAGE_LOAD);
      await expectNoErrorPage(page);
    },
  );

  test(
    'an unknown address under /user shows the not-found page',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/user/no-such-page');

      await expect(
        page.getByText('Sorry, the page you visited does not exist.'),
      ).toBeVisible(PAGE_LOAD);
      // Checked after the page has shown, so a redirect can't slip past it.
      await expect(page).toHaveURL(/\/user\/no-such-page$/);
    },
  );
});
