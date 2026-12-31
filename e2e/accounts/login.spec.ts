// End-to-end test (FE) for logging in and out (plan 4, Step 5): the whole
// running app, in a real browser, as a person uses it, the fake API answering
// in the backend's shape.
//
// Stories:
// - WACC.D1.VI.J2.A2: a page behind the login sends a logged-out visit to the
//   login page, remembering where it was going.
// - WACC.D1.VI.J2.A1: logging in by email lands on that page. (The header's
//   avatar keeps upstream's fixed title, ProUser: the username in the header
//   waits, plan 4's P4-AD5.)
// - WACC.D1.US.J1.A1: logging out from the header lands on the login page.
import { expect, PAGE_LOAD, test } from '../safety-net/fixtures';

const STORIES = {
  tag: ['@WACC.D1.VI.J2.A2', '@WACC.D1.VI.J2.A1', '@WACC.D1.US.J1.A1'],
};

test(
  'a logged-out visit logs in, lands where it was going, and logs out',
  STORIES,
  async ({ page }) => {
    await page.goto('/me/profile');
    await expect(page).toHaveURL(
      /\/login\?redirect=%2Fme%2Fprofile$/,
      PAGE_LOAD,
    );

    await page
      .getByLabel('Username or email')
      .fill('Peter@Example.com', PAGE_LOAD);
    await page.getByLabel('Password').fill('ant.design');
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page).toHaveURL(/\/me\/profile$/, PAGE_LOAD);
    await expect(page.getByText('peter-parker')).toBeVisible(PAGE_LOAD);

    // The menu under the avatar, labelled ProUser; 退出登录: "log out".
    await page.getByText('ProUser').hover(PAGE_LOAD);
    await page.getByText('退出登录').click();
    await expect(page).toHaveURL(/\/login/, PAGE_LOAD);
  },
);

// Plan 4, Step 6. Story WACC.D1.US.J1.A2: a request answered 401 while I was
// logged in takes me to the login page, told my session has ended,
// remembering the page I was on.
const SESSION_ENDED = { tag: '@WACC.D1.US.J1.A2' };

test(
  'a session that ended while I was away sends me to log in again, told so',
  SESSION_ENDED,
  async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Username or email').fill('tony-stark', PAGE_LOAD);
    await page.getByLabel('Password').fill('ant.design');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).not.toHaveURL(/\/login/, PAGE_LOAD);

    // The session ends behind the app's back, as one that idled out would:
    // the fake API forgets who is logged in.
    await page.evaluate(() =>
      localStorage.setItem('fake-api:access', JSON.stringify('')),
    );
    await page.getByRole('menuitem', { name: 'My profile' }).click();

    await expect(page).toHaveURL(/\/login\?redirect=.*ended=1$/, PAGE_LOAD);
    await expect(
      page.getByText('Your session has ended. Please log in again.'),
    ).toBeVisible(PAGE_LOAD);
  },
);
