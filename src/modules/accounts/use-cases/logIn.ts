// Logging in (plan 4, Step 5; WACC.D1.VI.J2.A1): one field takes the username
// or the email, sent trimmed (the backend matches the email in any case);
// the password goes as typed. A field left empty is refused at that field,
// and nothing is sent. Which of an unknown account and a wrong password it
// was, the backend never says (one 401 message for both).
import type { AccountGateway } from './AccountGateway';
import { Refused } from './Refused';

export type LogInForm = { identifier: string; password: string };

export async function logIn(
  gateway: AccountGateway,
  form: LogInForm,
): Promise<void> {
  const identifier = form.identifier.trim();
  const fields: Record<string, string> = {};
  if (!identifier) fields.identifier = 'accounts.logIn.identifierNeeded';
  if (!form.password) fields.password = 'accounts.logIn.passwordNeeded';
  if (Object.keys(fields).length > 0) throw new Refused(fields);

  await gateway.logIn(identifier, form.password);
}
