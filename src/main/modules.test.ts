// Unit tests (FU) for the list of modules (plan 3, Steps 5 to 7): which
// entries the app is made of, in the menu's order. Only the wiring: each
// entry's own tests are beside it (AGENTS.md Clause 8.4).
//
// Stories:
// - WMOD.D1.DV.J1.A1: a feature of the product is added as a module, beside
//   the others, by one entry here.
// - WMOD.D1.DV.J1.A2: one entry wires a module in.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { modules } from './modules';
import { registered } from './registered';

const it = taggedIt('WMOD.D1.DV.J1.A1', 'WMOD.D1.DV.J1.A2');

describe('the list of modules', () => {
  it("lists upstream's demo pages, then the accounts, users and organizations modules", () => {
    expect(modules.map((module) => module.name)).toEqual([
      'demo-pages',
      'accounts',
      'users',
      'organizations',
    ]);
  });

  it("gives the app the accounts module's page and menu item", () => {
    expect(registered.routes).toContainEqual(
      expect.objectContaining({ path: '/me/profile', name: 'my-profile' }),
    );
  });
});
