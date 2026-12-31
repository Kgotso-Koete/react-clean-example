// The users page as the app shows it (plan 5): the page, handed its real use
// cases over the real adapter, and the platform roles for the roles each
// person may give.
import { rolesManagedBy } from '@shared/auth/platformRoles';
import { usersApi } from '../infra/usersApi';
import UsersPage from '../presentation/UsersPage';
import { listUsers } from '../use-cases/listUsers';
import {
  createUser,
  setPassword,
  updateUser,
} from '../use-cases/lookAfterUsers';

export default function UsersRoute() {
  return (
    <UsersPage
      loadPage={(request) => listUsers(usersApi, request)}
      loadMyRole={() => usersApi.myRole()}
      rolesGivenBy={rolesManagedBy}
      create={(values) => createUser(usersApi, values)}
      update={async (account, values) => {
        await updateUser(usersApi, account, values);
      }}
      setPassword={(account, values) =>
        setPassword(usersApi, account.id, values)
      }
      setActive={(account, active) => usersApi.setActive(account.id, active)}
      setAdmin={(account, admin) => usersApi.setAdmin(account.id, admin)}
    />
  );
}
