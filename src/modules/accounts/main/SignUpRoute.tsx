// The sign-up page as the app shows it (plan 4, Step 4): the page, handed its
// real use case, given the real adapter to the backend's account routes. The
// module's main/ layer puts them together, as ProfileRoute does.
import { useCurrentUser } from '@shared/auth/currentUser';
import { Navigate } from 'react-router';
import { accountApi } from '../infra/accountApi';
import SignUpPage from '../presentation/SignUpPage';
import { signUp } from '../use-cases/signUp';

export default function SignUpRoute() {
  const { currentUser, isPending } = useCurrentUser();

  // Someone already logged in is sent into the app (WACC.D1.VI.J2.A2): the
  // backend refuses a sign-up while logged in (403), as LogInRoute's login.
  // Nothing shows while that's being found out, so the form doesn't flash up.
  if (isPending) return null;
  if (currentUser) return <Navigate to="/" replace />;

  return <SignUpPage signUp={(account) => signUp(accountApi, account)} />;
}
