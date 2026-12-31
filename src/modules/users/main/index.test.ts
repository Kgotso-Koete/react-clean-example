// Unit tests (FU) for the users module's declaration (plan 5, Step 2).
//
// Story WADM.D1.US.J1.A2: the user-management screens stay out of sight
// unless I'm a platform admin: their route asks upstream's canAdmin rule,
// which the platform roles answer (P5-AD2).
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { users } from './index';

const it = taggedIt('WADM.D1.US.J1.A2');

describe('the users module', () => {
  it('gives the accounts table at /users, for platform admins only', () => {
    expect(users.name).toBe('users');
    expect(users.routes).toContainEqual(
      expect.objectContaining({
        path: '/users',
        name: 'users',
        access: 'canAdmin',
      }),
    );
    expect(users.messages['en-US']['menu.users']).toBe('Users');
  });
});
