// Unit tests (FU) for a member row's state (plan 6, Step 3; P6-AD4): the
// backend sends no status, only dates.
//
// Story WORG.D3.OM.J3.A1: pending invitations are marked as pending, with
// when they expire.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { memberState } from './Member';

const it = taggedIt('WORG.D3.OM.J3.A1');
const NOW = Date.parse('2026-12-31T12:00:00Z');

describe("a member row's state", () => {
  it('is accepted once accepted, pending until it expires, then expired', () => {
    expect(
      memberState({ acceptedAt: '2026-12-01T09:00:00Z', expiresAt: null }, NOW),
    ).toBe('accepted');
    expect(
      memberState({ acceptedAt: null, expiresAt: '2027-01-03T09:00:00Z' }, NOW),
    ).toBe('pending');
    expect(
      memberState({ acceptedAt: null, expiresAt: '2026-12-28T09:00:00Z' }, NOW),
    ).toBe('expired');
  });
});
