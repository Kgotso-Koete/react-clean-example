// End-to-end test (FE) for signing up (plan 4, Step 4): the whole running app,
// in a real browser, as a visitor uses it, the fake API answering in the
// backend's shape.
//
// Story WACC.D1.VI.J1.A1: a visitor, not logged in, opens the sign-up page,
// fills in the four fields, and is told the account is ready, with a way to
// log in; a username another account has is shown at its field.
import { expect, PAGE_LOAD, test } from '../safety-net/fixtures';

const STORY = { tag: '@WACC.D1.VI.J1.A1' };

test.describe('Signing up', () => {
  test(
    'a visitor creates an account, and is offered a way to log in',
    STORY,
    async ({ page }) => {
      // Not logged in: the page is open to visitors.
      await page.goto('/signup');
      await expect(page.getByText('Create your account')).toBeVisible(
        PAGE_LOAD,
      );

      await page.getByLabel('Username').fill('miles-morales');
      await page.getByLabel('Email').fill('miles@example.com');
      await page.getByLabel('Phone number').fill('0821000016');
      await page.getByLabel('Password').fill('SpiderVerse2024!');
      await page.getByRole('button', { name: 'Sign up' }).click();

      await expect(page.getByText('Your account is ready.')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    },
  );

  test(
    'a username another account has is shown at its field',
    STORY,
    async ({ page }) => {
      await page.goto('/signup');
      await expect(page.getByText('Create your account')).toBeVisible(
        PAGE_LOAD,
      );

      await page.getByLabel('Username').fill('peter-parker');
      await page.getByLabel('Email').fill('miles@example.com');
      await page.getByLabel('Phone number').fill('0821000016');
      await page.getByLabel('Password').fill('SpiderVerse2024!');
      await page.getByRole('button', { name: 'Sign up' }).click();

      await expect(page.getByText('Username already exists.')).toBeVisible();
    },
  );
});
