// End-to-end tests (FE) for the organization screens (plan 6): the whole
// running app, in a real browser, the fake API answering in the backend's
// shape. Journey tests: each walks a person's steps, carrying every story on
// its path.
import { expect, logIn, PAGE_LOAD, test } from '../safety-net/fixtures';

// peter-parker (the fake login `user`) accepts the Justice League's
// invitation, and finds it among his organizations, as an Admin.
const JOINS = {
  tag: ['@WORG.D2.US.J3.A1', '@WORG.D2.US.J3.A2', '@WORG.D1.OM.J1.A1'],
};

test(
  'an invitee accepts an invitation and finds the organization in their list',
  JOINS,
  async ({ page }) => {
    await logIn(page, 'user');
    await page.getByRole('menuitem', { name: 'Invitations' }).click(PAGE_LOAD);
    await expect(page.getByText('Justice League')).toBeVisible(PAGE_LOAD);

    await page.getByRole('button', { name: 'Accept' }).click();
    await expect(page.getByText('No invitations')).toBeVisible(PAGE_LOAD);

    await page.getByRole('menuitem', { name: 'Organizations' }).click();
    await page.getByRole('link', { name: 'Justice League' }).click(PAGE_LOAD);
    await expect(page.getByText('My role: Admin')).toBeVisible(PAGE_LOAD);
  },
);

// tony-stark (the fake login `admin`) isn't in the Daily Bugle: its page
// looks as if it doesn't exist, never "no access".
const OUTSIDER = { tag: ['@WORG.D1.US.J2.A1', '@WORG.D3.OM.J3.A1'] };

test(
  "an organization I'm not in looks as if it doesn't exist; mine shows its members",
  OUTSIDER,
  async ({ page }) => {
    await logIn(page, 'admin');
    await page.goto('/organizations/a0000000-0000-4000-8000-000000000004');
    await expect(
      page.getByText('Sorry, the page you visited does not exist.'),
    ).toBeVisible(PAGE_LOAD);
    await expect(page.getByText('Daily Bugle')).toHaveCount(0);

    await page.goto('/organizations/a0000000-0000-4000-8000-000000000001');
    await expect(page.getByText('natasha-romanoff')).toBeVisible(PAGE_LOAD);
  },
);
