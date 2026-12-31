// The log-in page as the app shows it (plan 4, Step 5): the page, handed its
// real use case over the real adapter, and what follows a login: the shell
// fetches who is logged in again (the header's username), then the person
// lands on the page they were trying to reach (`?redirect=`), or the home
// page. The redirect is only ever an address in this app (it starts with one
// /, never two), so a link can't send someone off to another site.
import { refreshCurrentUser, useCurrentUser } from '@shared/auth/currentUser';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { accountApi } from '../infra/accountApi';
import LogInPage from '../presentation/LogInPage';
import { logIn } from '../use-cases/logIn';

// An address in this app, or the home page.
function safeRedirect(redirect: string | null) {
  return redirect?.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/';
}

export default function LogInRoute() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, isPending } = useCurrentUser();

  // Someone already logged in has nothing to do here: the backend refuses a
  // second login (403, "You are already authenticated."), so they go on to
  // the page they were trying to reach. Nothing shows while that's being
  // found out, so the form doesn't flash up first.
  if (isPending) return null;
  if (currentUser) {
    return <Navigate to={safeRedirect(searchParams.get('redirect'))} replace />;
  }

  return (
    <LogInPage
      logIn={(form) => logIn(accountApi, form)}
      // The app sends a person whose session ended here with ?ended=1
      // (src/main/index.tsx; plan 4, Step 6).
      sessionEnded={searchParams.get('ended') === '1'}
      // The password page sends a person here with ?changed=1 (Step 7).
      passwordChanged={searchParams.get('changed') === '1'}
      onLoggedIn={async () => {
        await refreshCurrentUser(queryClient).catch(() => undefined);
        navigate(safeRedirect(searchParams.get('redirect')), {
          replace: true,
        });
      }}
    />
  );
}
