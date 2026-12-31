// An organization's field rules (plan 6, Step 2; P6-AD5;
// WORG.D1.US.J1.A1), the backend's own, checked before sending so a mistake
// shows at its field at once. Copied from the backend's value objects at its
// commit 43548062 (core/common/value_objects/organization_name.py:21-31, and
// base/core/common/value_objects/description.py:25-26). Each gives a
// translation id, or nothing when the value keeps the rules.

const NAME_MAX = 100;
const DESCRIPTION_MAX = 1000;

export function nameProblem(name: string): string | undefined {
  if (name.length < 1 || name.length > NAME_MAX) {
    return 'organizations.name.length';
  }
  if (!/^[A-Za-z0-9 _-]+$/.test(name)) return 'organizations.name.characters';
  if (!/^[A-Za-z0-9]/.test(name) || !/[A-Za-z0-9]$/.test(name)) {
    return 'organizations.name.ends';
  }
  if (/[ _-]{2}/.test(name)) return 'organizations.name.consecutive';
  return undefined;
}

export function descriptionProblem(description: string): string | undefined {
  return description.length < 1 || description.length > DESCRIPTION_MAX
    ? 'organizations.description.length'
    : undefined;
}
