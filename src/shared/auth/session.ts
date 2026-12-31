// Logging out, through the session's port (plan 4, Step 5; P4-AD1): the
// header calls logOut(), and whoever provides the session does it: the
// accounts module, against the backend's DELETE /api/v1/account/logout/, or,
// with no module providing one, upstream's fake log-out. Handed in at
// start-up by src/main/index.tsx, since shared code never imports a module
// (as the logged-in person's fetcher is, currentUser.ts).

export type LogOut = () => Promise<void>;

let handedIn: LogOut | undefined;

// Hands in the log-out, once, at start-up; `undefined` takes it back (tests).
export function setLogOut(logOut: LogOut | undefined) {
  handedIn = logOut;
}

// A 401 from the API (plan 4, Step 6; P4-AD6): the API client reports every
// one here, and the app's handler, handed in at start-up by
// src/main/index.tsx, decides what it means: for someone logged in, their
// session has ended (they're sent to the login page, told so); for nobody, it
// means nothing more.
let onSessionEnded: (() => void) | undefined;

export function setSessionEndedHandler(handler: (() => void) | undefined) {
  onSessionEnded = handler;
}

export function sessionEnded() {
  onSessionEnded?.();
}

export async function logOut() {
  if (!handedIn) {
    throw new Error(
      'session: no log-out was handed in at start-up (setLogOut)',
    );
  }
  await handedIn();
}
