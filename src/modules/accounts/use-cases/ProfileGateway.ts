// The port the profile's use cases declare (plan 3, Step 7): what they need
// from outside, without saying how it's done. The infra layer's adapter,
// infra/profileApi.ts, does it with the backend's REST API; a test does it
// with a fake. The port sits here, beside the use cases that need it, as
// clean-react keeps its ports beside its use cases (plan 3, finding 12), so
// the use cases import nothing but the domain (the boundary rule
// use-cases-import-only-domain).
import type { Profile } from '../domain/Profile';

// The fields a change can carry; one left out isn't changed. `description:
// null` removes it. A changed email needs the current password.
export type ProfileChanges = {
  username?: string;
  email?: string;
  phoneNumber?: string;
  description?: string | null;
  currentPassword?: string;
};

export type ProfileGateway = {
  // One's own profile.
  getMine(): Promise<Profile>;
  // Changes it, and gives it back as the backend now holds it. Rejects with
  // ProfileRefused when the backend refuses the change.
  updateMine(changes: ProfileChanges): Promise<Profile>;
};

// The form's fields an error can be shown at.
export type ProfileField =
  | 'username'
  | 'email'
  | 'phoneNumber'
  | 'description'
  | 'currentPassword';

// A change refused, and the field it was refused at: by the domain's rules
// before anything is sent (`message` is then a translation id, such as
// 'accounts.username.length'), or by the backend (`message` is then the
// backend's own text, such as 'Username already exists.').
export class ProfileRefused extends Error {
  constructor(
    readonly field: ProfileField,
    message: string,
  ) {
    super(message);
    this.name = 'ProfileRefused';
  }
}
