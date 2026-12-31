// Unit tests (FU) for the description's rules (plan 3, Step 7): 1 to 1000
// characters, as the backend's own (fastapi-clean-example,
// src/app/base/core/common/value_objects/description.py), and never blank,
// as the story asks; removing it is its own action, which sends null.
//
// Story WACC.D2.US.J2.A2: the description is 1 to 1000 characters and may
// have line breaks; a blank one is refused.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { descriptionProblem } from './Description';

const it = taggedIt('WACC.D2.US.J2.A2');

describe('descriptionProblem', () => {
  it('accepts 1 to 1000 characters, line breaks included', () => {
    expect(descriptionProblem('Friendly.\nNeighbourhood.')).toBeUndefined();
    expect(descriptionProblem('a'.repeat(1000))).toBeUndefined();
  });

  it('refuses more than 1000 characters', () => {
    expect(descriptionProblem('a'.repeat(1001))).toBe(
      'accounts.description.length',
    );
  });

  it('refuses a blank one: empty, or only spaces and line breaks', () => {
    expect(descriptionProblem('')).toBe('accounts.description.blank');
    expect(descriptionProblem('  \n ')).toBe('accounts.description.blank');
  });
});
