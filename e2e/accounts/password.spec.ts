// End-to-end test (FE) for changing the password (plan 4, Step 7): the whole
// running app, in a real browser, the fake API answering in the backend's
// shape.
//
// Story WACC.D2.US.J3.A1: I give my current password and a new one twice;
// success ends every session I have, this one included: the screen says so
// and takes me to the login page, where the new password works.
import { expect, PAGE_LOAD, test } from '../safety-net/fixtures';

const STORY = { tag: '@WACC.D2.US.J3.A1' };

test(
  'a new password ends my session, and is the one that logs me in after',
  STORY,
  async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Username or email').fill('peter-parker', PAGE_LOAD);
    await page.getByLabel('Password').fill('ant.design');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).not.toHaveURL(/\/login/, PAGE_LOAD);

    await page.goto('/me/password');
    await page.getByLabel('Current password').fill('ant.design', PAGE_LOAD);
    await page
      .getByLabel('New password', { exact: true })
      .fill('WebSlinger2024!');
    await page.getByLabel('New password again').fill('WebSlinger2024!');
    await page.getByRole('button', { name: 'Change password' }).click();

    await expect(page).toHaveURL(/\/login/, PAGE_LOAD);
    await expect(
      page.getByText('Your password is changed. Please log in again.'),
    ).toBeVisible(PAGE_LOAD);

    await page.getByLabel('Username or email').fill('peter-parker');
    await page.getByLabel('Password').fill('WebSlinger2024!');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).not.toHaveURL(/\/login/, PAGE_LOAD);
  },
);
