// End-to-end test (FE) for the accounts module's first page (plan 3, Step 7):
// the whole running app, in a real browser, as a person uses it. The fake API
// answers, as it does for every screen until plan 4 talks to the backend.
//
// Stories:
// - WMOD.D1.DV.J1.A2: a registered module's page opens from its menu item
//   and by its address; its one entry in src/main/modules.ts wired its page,
//   menu item, translations and fake API answers.
// - WACC.D2.US.J2.A1: I see my own profile.
// - WACC.D2.US.J2.A2: I change my description, and it stays changed.
//
// It uses the safety net's fixture, so the internet is blocked and an
// uncaught error in the page fails the test, as in every end-to-end test.
import { expect, logIn, PAGE_LOAD, test } from '../safety-net/fixtures';

const STORIES = {
  tag: ['@WMOD.D1.DV.J1.A2', '@WACC.D2.US.J2.A1', '@WACC.D2.US.J2.A2'],
};

test.describe('My profile', () => {
  test(
    'opens from the menu, takes a new description, and keeps it after a reload',
    STORIES,
    async ({ page }) => {
      // admin's profile is the fake API's tony-stark.
      await logIn(page, 'admin');

      await page.getByRole('menuitem', { name: 'My profile' }).click();
      await expect(page).toHaveURL(/\/me\/profile$/, PAGE_LOAD);
      await expect(page.getByText('tony-stark')).toBeVisible(PAGE_LOAD);
      await expect(
        page.getByText('Genius, billionaire, philanthropist.'),
      ).toBeVisible();

      await page.getByRole('button', { name: 'Edit' }).click();
      await page.getByLabel('Description').fill('I am Iron Man.');
      await page.getByRole('button', { name: 'Save' }).click();
      await expect(page.getByText('Your profile is saved.')).toBeVisible();

      // The fake API remembers it in this browser, as the backend would.
      await page.reload();
      await expect(page.getByText('I am Iron Man.')).toBeVisible(PAGE_LOAD);
    },
  );

  test('opens by its address too', STORIES, async ({ page }) => {
    await logIn(page, 'user');

    await page.goto('/me/profile');

    // user's profile is the fake API's peter-parker, who has no description.
    await expect(page.getByText('peter-parker')).toBeVisible(PAGE_LOAD);
    await expect(page.getByText('No description')).toBeVisible();
  });
});
