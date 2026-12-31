// A password's rules (plan 4, Step 3): the backend's own, as the stories give
// them (WACC.D1.VI.J1.A1, WACC.D2.US.J3.A1): 12 to 128 characters, with a
// letter, a digit and one of !@#$%^&*()_+-=[]{}|;:,.<>?. Checked in that
// order, so the form names the first thing to fix. A translation id
// (the module's main/messages.ts).

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

const LETTER = /[A-Za-z]/;
const DIGIT = /\d/;
const SPECIAL = /[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/;

export function passwordProblem(value: string): string | undefined {
  if (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) {
    return 'accounts.password.length';
  }
  if (!LETTER.test(value)) return 'accounts.password.letter';
  if (!DIGIT.test(value)) return 'accounts.password.digit';
  if (!SPECIAL.test(value)) return 'accounts.password.special';
  return undefined;
}
