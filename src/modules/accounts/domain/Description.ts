// A description's rules (plan 3, Step 7): 1 to 1000 characters, the
// backend's own (fastapi-clean-example,
// src/app/base/core/common/value_objects/description.py), line breaks
// allowed; and never blank, as the story asks (WACC.D2.US.J2.A2). To have no
// description is its own action, "Remove description", which sends null.

export const DESCRIPTION_MAX = 1000;

// What's wrong with a description, or undefined when it's fine. A
// translation id (the module's main/messages.ts).
export function descriptionProblem(value: string): string | undefined {
  if (value.trim() === '') return 'accounts.description.blank';
  if (value.length > DESCRIPTION_MAX) return 'accounts.description.length';
  return undefined;
}
