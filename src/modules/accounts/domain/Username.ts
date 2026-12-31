// A username's rules (plan 3, Step 7): the backend's own, in its order
// (fastapi-clean-example, src/app/base/core/common/value_objects/
// username.py), so the form refuses what the backend would, before anything
// is sent. The domain layer: rules only, importing nothing of the module's
// other layers (the boundary rule domain-imports-no-layer).
//
// Each problem is a translation id, which the page shows in the person's
// language (the module's main/messages.ts).

export const USERNAME_MIN = 5;
export const USERNAME_MAX = 20;

const ALLOWED = /^[A-Za-z0-9._-]+$/;
const STARTS_WELL = /^[A-Za-z0-9]/;
const ENDS_WELL = /[A-Za-z0-9]$/;
const TWO_SPECIALS = /[._-]{2,}/;

// What's wrong with a username, or undefined when the backend would take it.
export function usernameProblem(value: string): string | undefined {
  if (value.length < USERNAME_MIN || value.length > USERNAME_MAX) {
    return 'accounts.username.length';
  }
  if (!ALLOWED.test(value)) return 'accounts.username.characters';
  if (!STARTS_WELL.test(value)) return 'accounts.username.start';
  if (!ENDS_WELL.test(value)) return 'accounts.username.end';
  if (TWO_SPECIALS.test(value)) return 'accounts.username.consecutive';
  return undefined;
}
