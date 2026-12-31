// One organization's page as the app shows it (plan 6, Steps 3 and 4): the
// page and its controls, handed their real use cases over the real adapter,
// for the organization the address names (/organizations/:id). After leaving
// or deleting it, I'm taken to my list.
import { useNavigate, useParams } from 'react-router';
import { organizationsApi as api } from '../infra/organizationsApi';
import OrganizationScreen from '../presentation/OrganizationScreen';
import { invite, updateOrganization } from '../use-cases/lookAfterOrganization';
import { findOrganization, listMembers } from '../use-cases/oneOrganization';

export default function OrganizationRoute() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  return (
    <OrganizationScreen
      // Keyed by the address's id, so another organization starts afresh.
      key={id}
      load={() => findOrganization(api, id)}
      loadMembers={(request) => listMembers(api, id, request)}
      myUsername={() => api.myUsername()}
      update={(organization, form) =>
        updateOrganization(api, organization, form)
      }
      delete={(organization) => api.delete(organization.id)}
      invite={(organization, form) => invite(api, organization.id, form)}
      changeRole={(organization, member, role) =>
        api.changeRole(organization.id, member.membershipId, role)
      }
      remove={(organization, member) =>
        api.remove(organization.id, member.membershipId)
      }
      onGone={() => navigate('/organizations', { replace: true })}
    />
  );
}
