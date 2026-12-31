// End-to-end tests (FE) for the users screens (plan 5): the whole running
// app, in a real browser, the fake API answering in the backend's shape.
//
// Story WADM.D1.US.J1.A1: a platform admin sees every account.
// Story WADM.D1.US.J1.A2: anyone else never sees the screens: no menu item,
// and the address shows the 403 page.
import { expect, logIn, PAGE_LOAD, test } from '../safety-net/fixtures';

const SEES_THEM = { tag: '@WADM.D1.US.J1.A1' };
const KEPT_OUT = { tag: '@WADM.D1.US.J1.A2' };

test(
  'a super admin opens Users from the menu and sees every account',
  SEES_THEM,
  async ({ page }) => {
    await logIn(page, 'admin');
    await page.getByRole('menuitem', { name: 'Users' }).click(PAGE_LOAD);

    await expect(page).toHaveURL(/\/users$/);
    await expect(page.getByText('ororo-munroe')).toBeVisible(PAGE_LOAD);
    await expect(page.getByText('16 accounts')).toBeVisible();
  },
);

// Plan 5, Step 4. A journey: a super admin takes an admin's rights away, then
// switches that account off (WADM.D3.US.J3.A2, WADM.D2.US.J2.A4,
// WADM.D2.US.J2.A5).
const LOOKS_AFTER = {
  tag: ['@WADM.D3.US.J3.A2', '@WADM.D2.US.J2.A4', '@WADM.D2.US.J2.A5'],
};

test(
  "a super admin takes an admin's rights away, then switches the account off",
  LOOKS_AFTER,
  async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/users');
    await expect(page.getByText('ororo-munroe')).toBeVisible(PAGE_LOAD);
    // Nobody looks after a super admin's account, the super admin included.
    await expect(
      page.getByRole('button', { name: 'Edit ororo-munroe' }),
    ).toHaveCount(0);

    await page
      .getByRole('button', { name: 'Take admin rights from miles-morales' })
      .click();
    await page.getByRole('button', { name: 'Take away', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Make miles-morales an admin' }),
    ).toBeVisible(PAGE_LOAD);

    await page
      .getByRole('button', { name: 'Switch off miles-morales' })
      .click();
    await page.getByRole('button', { name: 'Switch off', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Switch on miles-morales' }),
    ).toBeVisible(PAGE_LOAD);
  },
);

test(
  'a user has no Users menu item, and its address shows the 403',
  KEPT_OUT,
  async ({ page }) => {
    await logIn(page, 'user');
    await expect(page.getByRole('menuitem', { name: 'Users' })).toHaveCount(0);

    await page.goto('/users');
    await expect(
      page.getByText('Sorry, you are not authorized to access this page.'),
    ).toBeVisible(PAGE_LOAD);
    await expect(page.getByText('ororo-munroe')).toHaveCount(0);
  },
);
