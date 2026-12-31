// Unit tests (FU) for which actions a row offers (plan 5, Step 4): only what
// my role may do to that account, as the platform roles say.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { actionsOn } from './actionsOn';

const on = { role: 'user', active: true };

// Story WADM.D2.US.J2.A5: an admin sees the actions on user accounts only; a
// super admin also on admin accounts; nobody on a super admin's.
describe('actions on an account, by my role', () => {
  const it = taggedIt('WADM.D2.US.J2.A5');

  it("an admin may look after a user's account, but not an admin's or a super admin's", () => {
    expect(actionsOn('admin', on)).toEqual(['edit', 'password', 'switchOff']);
    expect(actionsOn('admin', { ...on, role: 'admin' })).toEqual([]);
    expect(actionsOn('admin', { ...on, role: 'super_admin' })).toEqual([]);
  });

  it("a super admin may look after an admin's, but nobody a super admin's", () => {
    expect(actionsOn('super_admin', { ...on, role: 'admin' })).toContain(
      'edit',
    );
    expect(actionsOn('super_admin', { ...on, role: 'super_admin' })).toEqual(
      [],
    );
    expect(actionsOn('user', on)).toEqual([]);
  });
});

// Story WADM.D2.US.J2.A4: switch an account off, and back on.
describe('switching off and on', () => {
  const it = taggedIt('WADM.D2.US.J2.A4');

  it('offers switching off an account that is on, and on one that is off', () => {
    expect(actionsOn('admin', on)).toContain('switchOff');
    expect(actionsOn('admin', { ...on, active: false })).toContain('switchOn');
    expect(actionsOn('admin', { ...on, active: false })).not.toContain(
      'switchOff',
    );
  });
});

// Stories WADM.D3.US.J3.A1, A2: only a super admin gives and takes admin
// rights, giving them only to users, taking them only from admins.
describe('admin rights', () => {
  const it = taggedIt('WADM.D3.US.J3.A1', 'WADM.D3.US.J3.A2');

  it('a super admin may make a user an admin, and take an admin back to user', () => {
    expect(actionsOn('super_admin', on)).toContain('makeAdmin');
    expect(actionsOn('super_admin', { ...on, role: 'admin' })).toContain(
      'takeAdmin',
    );
    expect(actionsOn('super_admin', on)).not.toContain('takeAdmin');
  });

  it('an admin may do neither', () => {
    expect(actionsOn('admin', on)).not.toContain('makeAdmin');
    expect(actionsOn('admin', on)).not.toContain('takeAdmin');
  });
});
