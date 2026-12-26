// The one place that keeps logged-out visitors out (plan 2, Step 5;
// Decision 5): every address but the three open ones needs a logged-in
// person. It sits above every route (withUserCheck), so it sees every
// address and every change of address.
//
// As Umi did: an empty <div /> until it knows who is logged in
// (src/.umi/plugin-initialState/Provider.tsx), then a logged-out visit is sent
// to the login page, remembering where it was going, in place of the address
// (getInitialState and the layout's onPageChange, upstream's src/app.tsx);
// on the open pages it fetches no one. The address comes from React Router
// since plan 2's Step 7, from Umi's router before.
import { Navigate, Outlet, useLocation } from 'react-router';
import { useCurrentUser } from './currentUser';
import { isOpenPath, loginRedirect } from './loginPath';

const RequireUser = () => {
  const location = useLocation();
  const open = isOpenPath(location.pathname);
  const { currentUser, isPending } = useCurrentUser({ enabled: !open });

  if (open) return <Outlet />;
  if (isPending) return <div />;
  if (!currentUser) return <Navigate to={loginRedirect(location)} replace />;
  return <Outlet />;
};

export default RequireUser;
