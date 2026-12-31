// Signing up (plan 4, Step 4; WACC.D1.VI.J1.A1): checks every field against
// its rule, refusing all the broken ones at once, at their fields, so the
// form shows each before anything is sent; then asks the port to create the
// account. Signing up doesn't log the person in: the backend only starts a
// session at login.
import { emailProblem, normalizeEmail } from '../domain/Email';
import { passwordProblem } from '../domain/Password';
import { phoneNumberProblem } from '../domain/PhoneNumber';
import { usernameProblem } from '../domain/Username';
import type { AccountGateway, NewAccount } from './AccountGateway';
import { Refused } from './Refused';

export async function signUp(
  gateway: AccountGateway,
  form: NewAccount,
): Promise<void> {
  const account = { ...form, email: normalizeEmail(form.email) };
  const problems = {
    username: usernameProblem(account.username),
    email: emailProblem(account.email),
    phoneNumber: phoneNumberProblem(account.phoneNumber),
    password: passwordProblem(account.password),
  };
  const fields = Object.fromEntries(
    Object.entries(problems).filter(([, problem]) => problem !== undefined),
  ) as Record<string, string>;
  if (Object.keys(fields).length > 0) throw new Refused(fields);

  await gateway.signUp(account);
}
