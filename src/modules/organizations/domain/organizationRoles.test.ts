// Unit tests (FU) for the organization roles (plan 6, Step 1): the one place
// the app holds the backend's three organization roles, their order, and the
// lowest role each action needs.
//
// Story WORG.D5.DV.J1.A1: owner > admin > member; edit and invite need an
// admin, delete an owner; only an owner gives "owner" or acts on an owner; a
// role the app doesn't know gets no actions.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { actsOn, allows, rolesGivenBy } from './organizationRoles';

const it = taggedIt('WORG.D5.DV.J1.A1');

describe('organization roles, as the backend has them', () => {
  it('each action needs at least its role', () => {
    expect(allows('member', 'seeMembers')).toBe(true);
    expect(allows('member', 'invite')).toBe(false);
    expect(allows('admin', 'invite')).toBe(true);
    expect(allows('admin', 'edit')).toBe(true);
    expect(allows('admin', 'delete')).toBe(false);
    expect(allows('owner', 'delete')).toBe(true);
  });

  it('an owner gives any role; an admin member or admin; a member none', () => {
    expect(rolesGivenBy('owner')).toEqual(['member', 'admin', 'owner']);
    expect(rolesGivenBy('admin')).toEqual(['member', 'admin']);
    expect(rolesGivenBy('member')).toEqual([]);
  });

  it("an owner acts on anyone's row; an admin on admins' and members'; a member on none", () => {
    expect(actsOn('owner', 'owner')).toBe(true);
    expect(actsOn('admin', 'admin')).toBe(true);
    expect(actsOn('admin', 'member')).toBe(true);
    expect(actsOn('admin', 'owner')).toBe(false);
    expect(actsOn('member', 'member')).toBe(false);
  });

  it('a role the app does not know gets nothing', () => {
    expect(allows('guest', 'seeMembers')).toBe(false);
    expect(allows(undefined, 'seeMembers')).toBe(false);
    expect(rolesGivenBy('guest')).toEqual([]);
    expect(actsOn('guest', 'member')).toBe(false);
    expect(actsOn('owner', 'guest')).toBe(false);
  });
});
