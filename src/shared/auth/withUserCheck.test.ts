// Unit tests (FU) for withUserCheck (plan 2, Step 5): every route goes under
// one route with no address of its own, whose element is RequireUser, so the
// login rule applies to every address in one place, as Umi's start-up did.
//
// Story WFND.D4.DV.J4.A2: the shell survives the swap.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { withUserCheck } from './withUserCheck';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

describe('withUserCheck', () => {
  it('puts every route under one route with no address, showing the check', () => {
    const routes = [
      { path: '/user' },
      { path: '/' },
      { id: 'platform-layout' },
    ];
    const check = { the: 'check' };

    const [root, ...others] = withUserCheck(routes, check);

    expect(others).toEqual([]);
    expect(root.id).toBe('platform-user-check');
    // No address: it matches whatever its routes match.
    expect(root.path).toBeUndefined();
    expect(root.element).toBe(check);
    expect(root.children).toBe(routes);
  });
});
