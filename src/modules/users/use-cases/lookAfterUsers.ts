// Looking after an account (plan 5, Step 3): creating one
// (WADM.D2.US.J2.A1), correcting its details (A2), and setting its password
// (A3). The field rules themselves are the backend's for now (P5-AD3): its
// 400 comes back at the field. What's checked here is what only the form
// knows: a password typed twice the same, and which fields changed.
import type { ManagedUser } from '../domain/ManagedUser';
import { Refused } from './Refused';
import type { NewUser, UserChanges, UsersGateway } from './UsersGateway';

const MISMATCH = new Refused({ passwordAgain: 'users.password.mismatch' });

export async function createUser(
  gateway: Pick<UsersGateway, 'create'>,
  { passwordAgain, ...account }: NewUser & { passwordAgain: string },
): Promise<void> {
  if (passwordAgain !== account.password) throw MISMATCH;
  await gateway.create(account);
}

// Only the fields that differ from the account as it was are sent; a
// description of null removes it. Nothing changed, nothing sent.
export async function updateUser(
  gateway: Pick<UsersGateway, 'update'>,
  account: ManagedUser,
  form: Required<UserChanges>,
): Promise<ManagedUser> {
  const changes: UserChanges = {};
  for (const key of Object.keys(form) as Array<keyof UserChanges>) {
    if (form[key] !== account[key])
      Object.assign(changes, { [key]: form[key] });
  }
  if (Object.keys(changes).length === 0) return account;
  return gateway.update(account.id, changes);
}

export async function setPassword(
  gateway: Pick<UsersGateway, 'setPassword'>,
  id: string,
  { password, passwordAgain }: { password: string; passwordAgain: string },
): Promise<void> {
  if (passwordAgain !== password) throw MISMATCH;
  await gateway.setPassword(id, password);
}
