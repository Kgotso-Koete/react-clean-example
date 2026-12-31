// Seeing and changing one's own profile (plan 3, Step 7; WACC.D2.US.J2.A1,
// A2): the module's use cases. They ask the port (ProfileGateway) for what
// they need, so they never know whether the backend or a fake answers, and
// hold the rules of a change: only what changed is sent, a changed email
// needs the current password, "Remove description" sends null, and a value
// the backend would refuse is refused first, at its field.
import { descriptionProblem } from '../domain/Description';
import { emailProblem, normalizeEmail } from '../domain/Email';
import type { Profile } from '../domain/Profile';
import { usernameProblem } from '../domain/Username';
import {
  type ProfileChanges,
  type ProfileGateway,
  ProfileRefused,
} from './ProfileGateway';

// What the edit form holds when it's saved.
export type ProfileForm = {
  username: string;
  email: string;
  phoneNumber: string;
  description: string;
  // "Remove description" was chosen: the description is cleared.
  removeDescription?: boolean;
  // Asked for when the email changes.
  currentPassword?: string;
};

export function getMyProfile(gateway: ProfileGateway): Promise<Profile> {
  return gateway.getMine();
}

// Saves what changed between the profile as it was (`before`) and the form,
// and gives the profile back as the backend now holds it; with nothing
// changed, sends nothing and gives `before` back. Rejects with ProfileRefused,
// at its field, for a value the backend would refuse or a missing password.
export async function updateMyProfile(
  gateway: ProfileGateway,
  before: Profile,
  form: ProfileForm,
): Promise<Profile> {
  const changes: ProfileChanges = {};

  if (form.username !== before.username) {
    refuseIf('username', usernameProblem(form.username));
    changes.username = form.username;
  }
  const email = normalizeEmail(form.email);
  if (email !== before.email) {
    refuseIf('email', emailProblem(email));
    if (!form.currentPassword) {
      throw new ProfileRefused('currentPassword', 'accounts.password.needed');
    }
    changes.email = email;
    changes.currentPassword = form.currentPassword;
  }
  if (form.phoneNumber !== before.phoneNumber) {
    changes.phoneNumber = form.phoneNumber;
  }
  if (form.removeDescription) {
    if (before.description !== null) changes.description = null;
  } else if (form.description !== (before.description ?? '')) {
    refuseIf('description', descriptionProblem(form.description));
    changes.description = form.description;
  }

  if (Object.keys(changes).length === 0) return before;
  return gateway.updateMine(changes);
}

function refuseIf(field: ProfileRefused['field'], problem?: string) {
  if (problem) throw new ProfileRefused(field, problem);
}
