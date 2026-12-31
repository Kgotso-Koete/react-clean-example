// Unit tests (FU) for the organizations module's declaration (plan 6, P6-AD2):
// its pages, in the layout, for anyone logged in. Each step adds its page.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { organizations } from './index';

describe('the organizations module', () => {
  const it = taggedIt('WORG.D1.OM.J1.A1');

  it('gives my organizations at /organizations, a menu item', () => {
    expect(organizations.name).toBe('organizations');
    expect(organizations.routes).toContainEqual(
      expect.objectContaining({
        path: '/organizations',
        name: 'organizations',
      }),
    );
    expect(organizations.messages['en-US']['menu.organizations']).toBe(
      'Organizations',
    );
  });
});

// Plan 6, Step 5. Story WORG.D2.US.J3.A1: my invitations, a page of their own.
describe('my invitations', () => {
  const it = taggedIt('WORG.D2.US.J3.A1');

  it('are at /invitations, a menu item', () => {
    expect(organizations.routes).toContainEqual(
      expect.objectContaining({ path: '/invitations', name: 'invitations' }),
    );
    expect(organizations.messages['en-US']['menu.invitations']).toBe(
      'Invitations',
    );
  });
});
