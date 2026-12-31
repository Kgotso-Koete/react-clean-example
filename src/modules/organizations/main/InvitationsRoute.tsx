// My invitations as the app shows them (plan 6, Step 5): the page, handed the
// real adapter. Accepting and declining need no rule of their own, so the
// page calls the port directly.
import { organizationsApi } from '../infra/organizationsApi';
import InvitationsPage from '../presentation/InvitationsPage';

export default function InvitationsRoute() {
  return (
    <InvitationsPage
      load={() => organizationsApi.invitations()}
      accept={(invitation) => organizationsApi.accept(invitation)}
      decline={(invitation) => organizationsApi.decline(invitation)}
    />
  );
}
