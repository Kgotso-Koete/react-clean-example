// Unit tests (FU) for withUserCheck (plan 2, Step 5): every route goes under
// one route with no address of its own, whose element is RequireUser, so the
// login rule applies to every address in one place, as Umi's start-up did.
//
// Story WFND.D4.DV.J4.A2: the shell survives the swap.
import { describe, expect, it } from 'vitest';
import { withUserCheck } from './withUserCheck';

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
