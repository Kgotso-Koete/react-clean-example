// An email's rules (plan 3, Step 7): the backend's own (fastapi-clean-example,
// src/app/base/core/common/value_objects/email.py), so the form refuses what
// the backend would. The backend trims and lowercases an email before it
// checks or stores it; so does normalizeEmail, so "Peter@Example.com" counts
// as the same email as "peter@example.com".

export const EMAIL_MAX = 254;

// The backend's own pattern: the usual local part, then a domain with at
// least one dot.
const USUAL_FORM =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

// What's wrong with an email, or undefined when the backend would take it.
// A translation id (the module's main/messages.ts).
export function emailProblem(value: string): string | undefined {
  const email = normalizeEmail(value);
  if (!email || email.length > EMAIL_MAX) return 'accounts.email.length';
  if (!USUAL_FORM.test(email)) return 'accounts.email.format';
  return undefined;
}
