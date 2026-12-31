// Unit tests (FU) for an organization's field rules (plan 6, Step 2; P6-AD5),
// the backend's, checked before sending.
//
// Story WORG.D1.US.J1.A1: the name is 1 to 100 characters of letters, digits,
// spaces, _ and -, starting and ending with a letter or digit, never two
// separators in a row; the description 1 to 1000 characters.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { descriptionProblem, nameProblem } from './organizationFields';

const it = taggedIt('WORG.D1.US.J1.A1');

describe("an organization's name", () => {
  it('takes letters, digits, spaces, _ and -', () => {
    expect(nameProblem('Fantastic Four')).toBeUndefined();
    expect(nameProblem('S_H-I_E-L_D 2')).toBeUndefined();
  });

  it('refuses one empty, too long, with other characters, badly ended, or doubled separators', () => {
    expect(nameProblem('')).toBe('organizations.name.length');
    expect(nameProblem('a'.repeat(101))).toBe('organizations.name.length');
    expect(nameProblem('Avengers!')).toBe('organizations.name.characters');
    expect(nameProblem('-Avengers')).toBe('organizations.name.ends');
    expect(nameProblem('Avengers ')).toBe('organizations.name.ends');
    expect(nameProblem('Aven  gers')).toBe('organizations.name.consecutive');
  });
});

describe("an organization's description", () => {
  it('is 1 to 1000 characters', () => {
    expect(descriptionProblem('Our team.')).toBeUndefined();
    expect(descriptionProblem('')).toBe('organizations.description.length');
    expect(descriptionProblem('a'.repeat(1001))).toBe(
      'organizations.description.length',
    );
  });
});
