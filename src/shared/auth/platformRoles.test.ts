// Unit tests (FU) for the platform roles (plan 5, Step 1): the one place the
// app holds the backend's three platform roles and who manages whom.
//
// Story WADM.D4.DV.J1.A1: a super admin manages admins and users, an admin
// manages users, nobody manages a super admin; every screen asks here.
// Story WADM.D4.DV.J1.A2: a role the app doesn't know gets no rights at all.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { canManage, isPlatformAdmin, rolesManagedBy } from './platformRoles';

describe('platform roles, as the backend has them', () => {
  const it = taggedIt('WADM.D4.DV.J1.A1');

  it('a super admin manages admins and users; an admin manages users; nobody manages a super admin', () => {
    expect(canManage('super_admin', 'admin')).toBe(true);
    expect(canManage('super_admin', 'user')).toBe(true);
    expect(canManage('admin', 'user')).toBe(true);
    expect(canManage('admin', 'admin')).toBe(false);
    expect(canManage('admin', 'super_admin')).toBe(false);
    expect(canManage('super_admin', 'super_admin')).toBe(false);
    expect(canManage('user', 'user')).toBe(false);
  });

  it('the roles each can give: an admin only user, a super admin user and admin', () => {
    expect(rolesManagedBy('admin')).toEqual(['user']);
    expect(rolesManagedBy('super_admin')).toEqual(['admin', 'user']);
    expect(rolesManagedBy('user')).toEqual([]);
  });

  it('admins and super admins are platform admins; users are not', () => {
    expect(isPlatformAdmin('admin')).toBe(true);
    expect(isPlatformAdmin('super_admin')).toBe(true);
    expect(isPlatformAdmin('user')).toBe(false);
  });
});

describe('a role the app does not know', () => {
  const it = taggedIt('WADM.D4.DV.J1.A2');

  it('gets no rights at all, and nobody manages it', () => {
    expect(isPlatformAdmin('owner')).toBe(false);
    expect(rolesManagedBy('owner')).toEqual([]);
    expect(canManage('owner', 'user')).toBe(false);
    expect(canManage('super_admin', 'owner')).toBe(false);
    expect(isPlatformAdmin(undefined)).toBe(false);
  });
});
