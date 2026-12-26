// Safety net (plan 2, Step 3): the app works at the address the README gives a
// person, http://127.0.0.1:5173 (WFND.D1.DV.J1.A1; port 8000 until plan 2's
// Step 7), not only at http://localhost:5173, where the rest of the safety
// net runs (playwright.config.ts's baseURL).
//
// A browser treats the two as different addresses. Since plan 2's Step 3 the
// app sends its requests to the API's own address (API_URL, by default
// http://localhost:8000, the backend's, Decision 22), so the page calls
// another address, and the fake API has to answer there too.
import { expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WFND.D1.DV.J1.A1' };

test.describe('The address the README gives', () => {
  test.use({ baseURL: 'http://127.0.0.1:5173' });

  test(
    'logging in as admin works at http://127.0.0.1:5173',
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/welcome');

      // Logged in as the admin: the Admin menu item shows.
      await expect(page).toHaveURL('http://127.0.0.1:5173/welcome');
      await expect(page.getByRole('menuitem', { name: 'Admin' })).toBeVisible(
        PAGE_LOAD,
      );
    },
  );
});
