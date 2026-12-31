// Changing the password (plan 4, Step 7; WACC.D2.US.J3.A1): the current
// password, the new one, and the new one again. Every broken rule is refused
// at its field before anything is sent: an empty current password, a new one
// that breaks the password's rules, and a second new one that differs from
// the first. Then the port changes it; the backend ends every session.
import { passwordProblem } from '../domain/Password';
import type { AccountGateway } from './AccountGateway';
import { Refused } from './Refused';

export type PasswordForm = {
  currentPassword: string;
  newPassword: string;
  newPasswordAgain: string;
};

export async function changePassword(
  gateway: AccountGateway,
  form: PasswordForm,
): Promise<void> {
  const fields: Record<string, string> = {};
  if (!form.currentPassword) {
    fields.currentPassword = 'accounts.logIn.passwordNeeded';
  }
  const rule = passwordProblem(form.newPassword);
  if (rule) fields.newPassword = rule;
  else if (form.newPasswordAgain !== form.newPassword) {
    fields.newPasswordAgain = 'accounts.password.mismatch';
  }
  if (Object.keys(fields).length > 0) throw new Refused(fields);

  await gateway.changePassword(form.currentPassword, form.newPassword);
}
