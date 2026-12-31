// My organizations' page as the app shows it (plan 6, Step 2): the page,
// handed its real use cases over the real adapter.
import { organizationsApi } from '../infra/organizationsApi';
import OrganizationsPage from '../presentation/OrganizationsPage';
import { createOrganization, listMine } from '../use-cases/myOrganizations';

export default function OrganizationsRoute() {
  return (
    <OrganizationsPage
      loadPage={(request) => listMine(organizationsApi, request)}
      create={(form) => createOrganization(organizationsApi, form)}
    />
  );
}
