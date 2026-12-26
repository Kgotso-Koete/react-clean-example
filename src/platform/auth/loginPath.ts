// Which addresses need a logged-in person, and where a logged-out visit is
// sent (plan 2, Step 5; Decision 5): the rules Umi's start-up applied
// (getInitialState in src/app.tsx), in one place.

export const LOGIN_PATH = '/user/login';

// The pages anyone may open without logging in, the three Umi's start-up
// fetched no one on.
const OPEN_PATHS = [LOGIN_PATH, '/user/register', '/user/register-result'];

export function isOpenPath(pathname: string) {
  return OPEN_PATHS.includes(pathname);
}

// The login page, remembering the address the person was trying to reach
// (with its query and hash), which the login page returns to afterwards.
export function loginRedirect({
  pathname,
  search,
  hash,
}: {
  pathname: string;
  search: string;
  hash: string;
}) {
  return `${LOGIN_PATH}?redirect=${encodeURIComponent(pathname + search + hash)}`;
}
