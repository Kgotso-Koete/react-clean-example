// Which addresses need a logged-in person, and where a logged-out visit is
// sent (plan 2, Step 5; Decision 5): the rules Umi's start-up applied
// (getInitialState in src/app.tsx), in one place.

// Upstream's login page, the one a logged-out visit is sent to until a module
// provides the session (plan 4, Step 5; P4-AD2): then that module's (the
// accounts module's /login), handed in at start-up by src/main/index.tsx.
export const LOGIN_PATH = '/user/login';
let currentLoginPath = LOGIN_PATH;

export function setLoginPath(path: string) {
  currentLoginPath = path;
}

export function loginPath() {
  return currentLoginPath;
}

// The pages anyone may open without logging in, the three Umi's start-up
// fetched no one on, the session's login page, and, since plan 4's Step 4,
// each module page whose route is marked `open` (such as the accounts
// module's /signup), handed in at start-up by src/main/index.tsx, since
// shared code never imports a module.
const OPEN_PATHS = [LOGIN_PATH, '/user/register', '/user/register-result'];
const handedIn = new Set<string>();

export function addOpenPaths(paths: string[]) {
  for (const path of paths) handedIn.add(path);
}

export function isOpenPath(pathname: string) {
  return (
    OPEN_PATHS.includes(pathname) ||
    pathname === currentLoginPath ||
    handedIn.has(pathname)
  );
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
  return `${currentLoginPath}?redirect=${encodeURIComponent(pathname + search + hash)}`;
}
