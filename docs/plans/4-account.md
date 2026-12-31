# Plan 4: Account screens

**Status:** written and built on 2026-12-31 in Autonomous Work (the run that built plan 3), v0.5.0; its decisions taken by the Agentic AI as autopilot decisions P4-AD1 to P4-AD9, for the Human Designer to review; Steps 1 to 7 built, the human checks written out and simulated (Step 8), not yet run by the Human Designer; nothing committed.

## Goal

A person can sign up, log in with their username or email, see and change their profile and password, log out, and always understand where they stand, against the backend's own account routes, which the fake API answers in the same shape until the app is pointed at the backend. Every error the backend sends is shown readably, the same way on every screen. The accounts module that plan 3 began (`src/modules/accounts/`, one's own profile) grows to hold all of it.

## User stories

The stories are in `docs/plans/user-stories/4-account-user-stories.md` (feature code `WACC`, actors VI visitor and US user). This plan builds:

- WACC.D1.VI.J1.A1: to sign up.
- WACC.D1.VI.J2.A1: to log in with my username or email.
- WACC.D1.VI.J2.A2: the pages behind the login to stay closed until I log in.
- WACC.D1.US.J1.A1: to log out from the header.
- WACC.D1.US.J1.A2: to be told plainly when my session has ended.
- WACC.D2.US.J2.A1 and A2: my profile, begun by plan 3's Step 7; this plan adds the header's new username after a change.
- WACC.D2.US.J3.A1: to change my password.
- WACC.D3.US.J4.A1: every error the backend sends shown readably.

The three API-key stories (WACC.D4) stay deferred (2026-12-03): the backend manages keys only on its public API, which a browser's session can't reach.

This plan never copies the stories; it cites them by ID.

## Research: the backend's contract, read in its code on 2026-12-31

From https://github.com/Kgotso-Koete/fastapi-clean-example, the repository beside this one (`../fastapi-clean-example`):

1. **The account routes** (`src/app/base/inbound/http/account/router.py`, prefix `/api/v1/account`):
   - `POST /signup/` with `username`, `password`, `email`, `phone_number` (`outbound/auth_ctx/handlers/sign_up.py`); answers 200 with the user (`id`, `username`, `email`, `phone_number`, `role`, `is_active`, `created_at`, `updated_at`, `core/queries/models/user.py`), and starts no session; 403 when already logged in ("You are already authenticated. Consider logging out."), 400 for a broken rule, 409 for a username, email or phone number in use, 429 over the abuse limit (`sign_up.py`, lines 49 to 61).
   - `POST /login/` with `identifier` (username or email) and `password` (`handlers/log_in.py`, line 25); answers 200 with the user and sets the session cookie; 401 "Invalid username or password." for an unknown account and a wrong password alike; 403 when already logged in; 429 over the limit (`log_in.py`, lines 40 to 52).
   - `DELETE /logout/`: 204 (`log_out.py`, line 27).
   - `PUT /password/` with `current_password`, `new_password`: 204, and every session of the user ends; 403 "Invalid password." for a wrong current one; 400 "New password must differ from current password." (`change_password.py`, lines 22 to 59; `outbound/auth_ctx/exceptions.py`, lines 15 and 19).
   - `GET` and `PATCH /profile/`: plan 3's Step 7.
2. **Errors** come as `{ "message": "..." }` (the backend's tests read `.json()["message"]`, `tests/base/integration/with_infra/account/test_update_own_profile.py`, line 155). The abuse limit's message is fixed, "Too many attempts. Please try again later.", with `Retry-After` the whole window, never a countdown (`core/common/services/rate_limiter.py`, lines 102 to 125).
3. **CSRF** (`inbound/http/csrf/protection.py`, its docstring, the contract every client follows): `GET /api/v1/account/csrf-token/` answers `{"csrf_token": "..."}` and sets the `csrf_token` cookie; every `POST`, `PUT`, `PATCH` and `DELETE` sends it back in the `X-CSRF-Token` header; a response that starts or ends a session (login, log-out) carries a fresh token in its own `X-CSRF-Token` header, to be used from then on. No client ever reads the cookie.
4. **The rules a form checks before sending** (the backend's value objects, as plan 3's Step 7 read them for the profile): username and email as there; password 12 to 128 characters with a letter, a digit and one of `!@#$%^&*()_+-=[]{}|;:,.<>?` (the story's criteria); a South African phone number, `0821000016` or `27821000016` (the story's criteria).
5. **Sessions** end after 5 minutes without use and 8 hours after logging in (the story's criteria, the backend's plan 17); the app learns it from a 401 on its next request.

## Autopilot decisions (2026-12-31), to review

Taken under the Human Designer's terms for this run (plan 3, "Autonomous Work of 2026-12-31"): no questions, each decision written here with its problem and options.

- **P4-AD1, the app's session comes from the backend's routes, through a port the accounts module provides.** The problem: today the shell asks upstream's fake `/api/currentUser` who is logged in (plan 3, Step 2's port), and upstream's demo login page sets it. The stories need the backend's login and profile instead, and the shell may not import the module.
  - A, a module may declare a `session` in its declaration (who is logged in, logging out, the login page's address), and `src/main/index.tsx` hands the first one listed to the shell's ports; with none listed, upstream's fake login stays. The fake API's upstream login and the backend-shaped one share one memory of who is logged in, so upstream's demo login page keeps working, and the safety net with it. 7/10. Taken.
  - B, the shell imports the accounts module: against plan 3's rules. 2/10.
  - C, two session sources by mode (fake or backend): two code paths to keep right. 4/10.
- **P4-AD2, the module's login and sign-up pages sit at `/login` and `/signup`,** outside the layout, and the shell's login address becomes the session's. Upstream's `/user/login` and `/user/register` stay as demo pages (plan 3's Decision 11 moves `/user/login` from "always kept" to the demos once a module provides a login page). 7/10, against reusing upstream's addresses (a module's page and upstream's at one address, 4/10).
- **P4-AD3, the CSRF token is the shared API client's job** (`src/shared/request.ts`): it fetches a token before the first write, sends it on every write, and takes the fresh one a login or log-out answers with. Every screen of every later plan then gets it free (WACC.D3's "the same handling serves every screen"). 8/10, against each adapter doing it (5/10).
- **P4-AD4, one shared reader turns any error into a readable message** (`src/shared/errors.ts`, WACC.D3.US.J4.A1): 400 and 422 at their field or above the form, 429 with its wait, 500 and 503 "Something went wrong on our side, please try again". 8/10, against each screen reading errors itself (4/10).
- **P4-AD5, the header shows the username from the backend's profile,** the shell's current user mapped from it (`name` is the username; `access` is `admin` for the backend's `admin` and `super_admin`, so upstream's `canAdmin` rule keeps meaning "an administrator"). 7/10.
- **P4-AD6, a 401 while logged in sends the person to the login page with "Your session has ended. Please log in again."**, remembering the page (WACC.D1.US.J1.A2), from the shared API client's error handling. Work kept in an open form: the message comes on the next request, so nothing is thrown away unasked; a form's own text stays until the person leaves the page. 6/10 (keeping form drafts across a login is plan 7's).
- **P4-AD8, upstream's header logs out through the app's session** (`AvatarDropdown.tsx`, two lines; Step 5). The problem: it called upstream's fake `outLogin()` and went to `/user/login`, which the backend has neither of. A, two lines changed, named here as a touch to upstream (AGENTS.md Clause 10.1(e)), 7/10, taken; B, a header of our own beside upstream's: a second avatar menu to keep in step, 4/10.
- **P4-AD9, the safety net's every-page title test gets 4 minutes** (Step 5). The problem: `e2e/safety-net/titles.spec.ts`'s "the pages inside the layout" visits about 30 pages in one test, each compiled on its first visit; alone the file took 1.8 minutes (`logs/plan4-step5-titles.log`), against the fixture's 2-minute limit, and in Step 5's full run it ran out at its last page and passed on its retry, which `failOnFlakyTests` fails the run for (`logs/plan4-step5-test-docker.log`: `58 passed`, `1 flaky`). A, `test.setTimeout(240_000)` in that one test, what it checks unchanged, 7/10, taken; B, split it into one test per page: more files' worth of logins, 5/10; C, run it again until it passes: hides the cause, 1/10.
- **P4-AD7, the fake API answers every route in the backend's shape** (`src/modules/accounts/main/fakeApi.ts`), with the CSRF contract, the abuse limit answered after 5 failed logins in a minute, and the two seeded people of plan 3 (tony-stark, peter-parker), so every screen can be tried with no backend. 8/10.

### Left open, for the review (2026-12-31)

What the build didn't finish, or chose without asking; each is also marked in the stories file.
- **The fake API's abuse limit (P4-AD7) isn't built:** it never answers 429. The screens show a 429 through the shared reader, proved by its unit tests (FU) only.
- **The header still shows upstream's "ProUser"** (P4-AD5): showing the username means touching upstream's `src/base/app.tsx`, left for a decision (WACC.D1.VI.J2.A1).
- **Keeping work in an open form across a login** is plan 7's (P4-AD6; WACC.D1.US.J1.A2).
- **The profile adapter (plan 3) still reads its errors its own way;** it should move onto `src/shared/errors.ts`, as the account adapter did. The profile use case doesn't check the phone number's rule before sending; the backend does.
- **Upstream's `/user/login` stays in the always-kept routes,** not moved to the demos as plan 3's Decision 11 said it would be once a module gives a login page: the safety net still visits it.
- **Nothing has run against the real backend.** Its CORS and cookie settings for the app's address come first.

## Proposed Changes

Smallest and riskiest first (AGENTS.md Clause 6.13): the shared pieces every screen leans on, then the screens. Each step: tests first, its RED seen, then its GREEN, then `make check` and `make test-docker`.

### Step 1: readable errors (WACC.D3.US.J4.A1)

- Tests first (FU), `src/shared/errors.test.ts`: a 400 with a message names its field when the message starts with one; a 422's detail list gives each field its message; a 429 gives "Too many attempts. Please try again later." with the wait from `Retry-After`; a 500 and a 503 give "Something went wrong on our side, please try again", the 503 with its wait; nothing else ever shows a JSON body or a stack.
- Then `src/shared/errors.ts`.
- **Built on 2026-12-31:** RED (`make test-file path=src/shared/errors.test.ts`, `logs/plan4-step1-red.log`): `Failed to resolve import "./errors"`. GREEN: `readableError`, giving `{ message, fields, retryAfterSeconds? }`; same command `Tests 8 passed (8)`, `WACC.D3.US.J4.A1: 8/8 (FU)`; `make check`: `Tests 189 passed (189)` (`logs/plan4-step1-check.log`). No screen uses it yet, so its `make test-docker` ran with Step 2's. The profile's adapter (plan 3) still reads its own errors; Step 4 moves it onto this reader.

### Step 2: the CSRF token in the shared API client (P4-AD3)

- Tests first (FU), added to `src/shared/request.test.ts`: a write fetches a token first and sends it as `X-CSRF-Token`; a read sends none; a fresh token in a response's `X-CSRF-Token` header is used from then on.
- Then `src/shared/request.ts`; the fake API answers `GET /api/v1/account/csrf-token/` and checks the header on writes.
- **Built on 2026-12-31:** RED (`make test-file path=src/shared/request.test.ts`, `logs/plan4-step2-red.log`): `TypeError: forgetCsrfToken is not a function` in the 4 new tests, tagged WSEC.D2.AT.J2.A1 (the attacker's cross-site write, stopped by the token). GREEN: `requestInterceptor` (upstream's placeholder, whose comment already named this) leaves a read as it is and makes a write wait for the token, fetched once through the same adapter; the response interceptor takes a fresh token from `X-CSRF-Token`; the token lives in memory only. Same command `Tests 26 passed (26)`, `WSEC.D2.AT.J2.A1: 4/4 (FU)`.
  - **Found while building:** every write now fetches a token first, so the fake API answers `GET /api/v1/account/csrf-token/` (`src/shared/mocks/csrf.ts`, test support), listed first in `src/main/mocks/handlers.ts`, and in the accounts module's integration tests' fake API; it doesn't refuse a write without the header (the client's own tests prove it's sent), a simplification of the backend noted here. `make check`: `Tests 193 passed (193)` (`logs/plan4-step2-check.log`); `make test-integration unit=accounts`: `Tests 12 passed (12)`.

### Step 3: the password and phone rules (domain)

- Tests first (FU): `Password.test.ts`, `PhoneNumber.test.ts` in `src/modules/accounts/domain/`.
- **Built on 2026-12-31:** RED (`make test-file path="src/modules/accounts/domain/Password.test.ts src/modules/accounts/domain/PhoneNumber.test.ts"`, `logs/plan4-step3-red.log`): both files stopped on missing modules. GREEN: `Password.ts` (length, then a letter, a digit, a special character, in that order) and `PhoneNumber.ts` (`0` and nine digits, or `27` and nine); same command `Tests 5 passed (5)` (`logs/plan4-step3-green.log`). The profile's use case doesn't check the phone number before sending yet; the backend's 400 shows at the field (plan 3, Step 7).

### Step 4: signing up (WACC.D1.VI.J1.A1)

- Tests first: use case (FU), adapter (FI), page `/signup` (FI), end to end (FE).
- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run <the five files>`, `logs/plan4-step4-red.log`): `./Refused` and `../main/SignUpRoute` missing, `loginPath.ts` without `addOpenPaths`, and no `/signup` route in the module's declaration. The use case's fake gateway was narrowed to `signUp` before the GREEN: the port grows a method per step.
  - **GREEN:** `use-cases/Refused.ts` (every field's problem at once, the shape of the shared reader's), `AccountGateway.ts` (the port, `signUp` for now), `signUp.ts`; `infra/accountApi.ts`, which reads every refusal through `src/shared/errors.ts`; `presentation/SignUpPage.tsx`, each field's rule shown before typing; `main/SignUpRoute.tsx`; the declaration's `/signup` route, `layout: false`, `hideInMenu`, and a new route detail, `open`, which `src/main/index.tsx` hands to the shell (`addOpenPaths`) so a visitor isn't sent to the login page; the fake API's `POST /api/v1/account/signup/` (passwords kept apart from profiles). Same command: `Test Files 20 passed (20)`, `Tests 92 passed (92)`, `WACC.D1.VI.J1.A1: 8/8 (FU), 5/5 (FI)`; `make check`: `Tests 202 passed (202)` (`logs/plan4-step4-check.log`).
  - **Found while building:** react-intl reads `{}` in a text as a placeholder ("SyntaxError: EMPTY_ARGUMENT"); the password rule's special characters are written `'{}'`, ICU's way of quoting.
  - **End to end:** `e2e/accounts/signup.spec.ts`, written after the page (its RED would have been the open page's missing form); `make test-docker-file path=e2e/accounts`: `4 passed (38.7s)`, `WACC.D1.VI.J1.A1: 2/2 (FE)` (`logs/plan4-step4-e2e.log`).

### Step 5: logging in, the session, and logging out (WACC.D1.VI.J2.A1, A2; WACC.D1.US.J1.A1; P4-AD1, AD2, AD5)

- Tests first: the session port in `src/shared/auth/` (FU); `register` gathering a module's session (FU); log-in use case (FU), adapter (FI), page `/login` (FI); end to end (FE): log in, see my username in the header, log out.
- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/accounts src/shared/auth src/main/registry.test.ts`, `logs/plan4-step5-red.log`): `LogInRoute`, `logIn`, `session` and `loginPath` missing; `accountApi.logIn` not a function; no session in the registry or the declaration.
  - **Found in the RED run:** the sign-up and profile pages' integration tests, green in Step 4, waited out 15 s each. One service worker serves every test file in the browser, and a file stopping MSW's worker in its `afterAll` stopped another file's fake API mid-test; the `integration` group now runs its files one at a time (`fileParallelism: false`).
  - **GREEN:** `src/shared/auth/session.ts` (`setLogOut`, `logOut`); `loginPath.ts` gains `setLoginPath` and `loginPath()`, the session's login page always open; `src/shared/module.ts`'s `SessionPort`, a declaration's optional `session`, which `register` gathers (the first listed); `src/main/index.tsx` hands the session's fetcher, log-out and login page to the shell, or upstream's fake login's with none; the accounts module's `/login` route, `LogInPage`, `LogInRoute` (refetches the person, then the safe `?redirect=`), `use-cases/logIn.ts`, the port's `logIn` and `logOut`, `main/session.ts` (the profile mapped to `API.CurrentUser`, P4-AD5); the fake API's login (username, or email in any case; one 401 for both failures; a fresh CSRF token in its answer) and log-out, sharing upstream's fake login's memory of who is logged in. Same command: `Test Files 26 passed (26)`, `Tests 118 passed (118)`, `WACC.D1.VI.J2.A1: 2/2 (FU), 6/6 (FI)`, `WACC.D1.US.J1.A1: 2/2 (FU), 3/3 (FI)`; `make check`: `Tests 211 passed (211)` (`logs/plan4-step5-check.log`).
  - **Touched, upstream's (P4-AD8):** `src/base/components/RightContent/AvatarDropdown.tsx`'s log-out: `outLogin()` became the session's `logOut()`, and its two `'/user/login'` the session's `loginPath()`. Upstream's own `outLogin` is the fake session's log-out (`src/main/index.tsx`).
  - **Changed on purpose, the safety net:** `e2e/safety-net/shell.spec.ts`'s "a logged-out visit to a page goes to the login page" now expects `/login` and its "Username or email" field (WACC.D1.VI.J2.A2), where it expected upstream's `/user/login`; upstream's page still logs in, as the safety net's `logIn` does.
  - **Not done, for review (P4-AD5):** the header's avatar keeps upstream's fixed title, "ProUser" (`src/base/app.tsx`, `avatarProps.title`): the username in the header needs one more touch to upstream's `app.tsx`, and the safety net hovers "ProUser". The shell's current user does carry the username as its `name`.
  - **End to end:** `e2e/accounts/login.spec.ts`: a logged-out visit to `/me/profile` lands on `/login?redirect=…`, logs in by email in another case, lands back on the profile, and logs out from the header.

### Step 6: the session ended (WACC.D1.US.J1.A2; P4-AD6)

- Tests first (FU), the shared API client: a 401 while logged in forgets the person and sends them to the login page with the message, remembering the page.
- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/shared/auth/session.test.ts src/shared/request.test.ts src/modules/accounts/presentation/LogInPage.int.test.tsx`, `logs/plan4-step6-red.log`): `session.ts` had no `sessionEnded`, the client didn't report a 401, and the login page didn't say the session ended. GREEN: `session.ts`'s `setSessionEndedHandler` and `sessionEnded`; the client reports every 401 to it, whatever the call shows itself; `src/main/index.tsx`'s handler acts only if someone was logged in (the current-user query holds a person): it forgets them and sends them to `loginRedirect(...)&ended=1`; `LogInRoute` reads `ended=1`, and `LogInPage` says "Your session has ended. Please log in again." Same command: `Tests 35 passed (35)`, `WACC.D1.US.J1.A2: 3/3 (FU), 1/1 (FI)`; `make check`: `Tests 214 passed (214)` (`logs/plan4-step6-check.log`). End to end, `e2e/accounts/login.spec.ts`'s second test ends the session behind the app's back (the fake API forgets who is logged in), opens My profile, and lands on the login page, told so: `make test-docker-file path=e2e/accounts`: `6 passed (57.9s)` (`logs/plan4-step6-e2e.log`).
  - **Work in an open form** (the story's third criterion): the person is sent away on the next request, which for a form is its Save; what they typed is lost with the page. Keeping it across a login is noted for plan 7, as P4-AD6 says.

### Step 7: changing the password (WACC.D2.US.J3.A1)

- Tests first: use case (FU), adapter (FI), page `/me/password` (FI), end to end (FE).
- **Built on 2026-12-31:** RED: the end-to-end test, on disk when Step 6's full run started, joined it and failed for the expected reason, `waiting for getByLabel('Current password')` (`logs/plan4-step6-test-docker.log`: `60 passed`, `1 failed`); then `docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/accounts` (`logs/plan4-step7-red.log`): `./changePassword` and `../main/PasswordRoute` missing, `accountApi.changePassword is not a function`, no `/me/password` route. GREEN: the port's `changePassword`; `use-cases/changePassword.ts` (an empty current password, the new one's rules, and a second new one that differs, each at its field); the adapter's `PUT /api/v1/account/password/`, its 403 at the current password's field; `PasswordPage` and `PasswordRoute` (the shell forgets the person, who lands on `/login?changed=1`, told "Your password is changed. Please log in again."); the `/me/password` route, menu item "My password"; the fake API's `PUT`, which ends the session. Same command: `Tests 68 passed (68)`, `WACC.D2.US.J3.A1: 6/6 (FU), 3/3 (FI)`; `make check`: `Tests 218 passed (218)` (`logs/plan4-step7-check.log`); `make test-docker-file path=e2e/accounts`: `7 passed (1.1m)` (`logs/plan4-step7-e2e.log`).

### Step 8: the human checks, simulated, then the commit

### Step 9: a logged-in person sent on from the login and sign-up pages (WACC.D1.VI.J2.A2)

- **Found by the Human Designer on 2026-12-31,** trying the app: the login page showed its form to someone the fake API already had logged in, and logging in was refused, "You are already authenticated. Consider logging out." (403, as the backend answers). It was in this plan's "Left open" list, the story's third criterion. Fixed at their request ("yes, fix it").
- **The login page:** RED, an integration test (FI), "sends me on to the page I was trying to reach", logged in as `user` and opening `/login?redirect=%2Fme%2Fprofile` (`make test-file path=src/modules/accounts/presentation/LogInPage.int.test.tsx`, `logs/plan4-fix-red.log`): the form showed, not the profile page. GREEN: `LogInRoute` asks who is logged in (`useCurrentUser`); someone is, it sends them on to the page they were going to, or the home page; nothing shows while it finds out, so the form doesn't flash up. Same command `Tests 5 passed (5)` (`logs/plan4-fix-green.log`); `make check`: `Tests 258 passed (258)` (`logs/plan4-fix-check.log`).
- **The sign-up page,** the same criterion: RED, an integration test (FI), "sends me into the app" (`make test-file path=src/modules/accounts/presentation/SignUpPage.int.test.tsx`, `logs/plan4-fix-red-2.log`): the form showed, not the home page. GREEN: `SignUpRoute` the same way, to the home page. `docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/accounts`: `Tests 70 passed (70)`, `WACC.D1.VI.J2.A2: 0/0 (FU), 2/2 (FI)` (`logs/plan4-fix-green-2.log`); `make check`: `Tests 258 passed (258)` (`logs/plan4-fix-check-2.log`).
- **Asked for at the same time: `make upd` and `make up` open the app in the browser.** The app runs in a container, with no browser or screen, so Vite can't open one; `scripts/makefile/open_browser.sh` runs on the developer's machine instead, waits for the app to answer, then opens it with `xdg-open` (Linux) or `open` (macOS), and prints the address where neither works. Nothing automated runs either target. No automated test: the opener is a shell script outside the app, which no test kind here reaches; tried by hand, `make upd` opened it in about 2 seconds (`logs/browser-open-upd.log`).
- **Full run, with no edits to `src/` or `e2e/` during it:** `make test-docker`: Vitest `Tests 327 passed (327)`, end to end `66 passed (11.0m)`, WACC.D1.VI.J2.A2 `3/3 (FU), 2/2 (FI)`, `1/1 (FE)` (`logs/plan4-fix-test-docker.log`).

### Step 10: the backend's address in `.secrets` (WSEC.D2.AT.J2.A4)

- **Asked for by the Human Designer on 2026-12-31:** the backend's address set in `.secrets` for Docker, as a deployment such as Vercel sets it in its own settings; `env.example` lists every setting with its default, `.secrets` holds a developer's own overrides, as the backend does. Frontend only: the backend's CORS is the backend's change (SEC.D2.AT.J1.A5), still to come.
- **What was missing:** the app already read `API_URL` (empty: `http://localhost:8000`) and `MOCK` (`none` turns the fake API off), but `docker-compose.yml` passed neither into the container, and `MOCK` skipped the settings loader, so no test proved it reached the app (AGENTS.md Clause 8.3(b)).
- **RED,** a loader test (FU) in `config/settings.test.ts`, MOCK passed as set, and empty when missing (`make test-file path=config/settings.test.ts`, `logs/settings-mock-red.log`): `expected undefined to be '"none"'`. **GREEN:** `appDefines` passes `MOCK`, and `vite.config.ts` drops its own copy; same command `Tests 5 passed (5)` (`logs/settings-mock-green.log`).
- **The wiring:** `env.example` lists `API_URL` and `MOCK`, empty by default, under a header that says how `.secrets` overrides it and gives the two lines for a running backend; `docker-compose.yml` passes both from `.env`. The browser opener opens `http://localhost:5173`: the backend's `SameSite=lax` cookie isn't sent between `127.0.0.1` and `localhost`, which the browser counts as two sites. The Human Designer's `.secrets` now has `MOCK=none` and `API_URL=http://localhost:8000`.
- **A fault found on the way:** the test stack reads the same `.env` as `make upd`, so a developer's `DISPLAY_DEMO_PAGES=false` (set in `.secrets` earlier the same day) would have hidden the demo pages the safety net visits. `docker-compose.test.yml` now pins the tests' `DISPLAY_DEMO_PAGES`, `MOCK` and `API_URL`. `docker compose ... config` shows each stack's resolved values: the developer's app `MOCK: none`, the test stack `MOCK: ""` and `DISPLAY_DEMO_PAGES: "true"`.
- **Checks:** `make check`: `Tests 260 passed (260)` (`logs/backend-switch-check.log`). `make test-docker`, run with that `.secrets` in place: Vitest `Tests 329 passed (329)`, end to end `66 passed (12.6m)`, WSEC.D2.AT.J2.A4 `2/2 (FU)` (`logs/backend-switch-test-docker.log`).
- **Not yet tried against the backend:** it wasn't running, and it has no CORS yet.

### Step 11: a dev-only proxy to the backend in Docker (WSEC.D2.AT.J2.A4)

- **Why:** the backend sends no CORS headers (its SEC.D2.AT.J1.A5, deferred to its plan 18), so a browser page at `http://localhost:5173` can't read its answers at `http://localhost:8000`. The Human Designer asked for the frontend to talk to the backend now, frontend only, never touching the backend (2026-12-31). A request for the backend's CORS was drafted for its own agent.
- **How:** with `API_PROXY_TARGET` set, Vite's dev server passes every `/api` request on to the backend, so the browser talks to the app's own address only (`API_URL=http://localhost:5173`). The app's container reaches the backend by its container name on the backend's Docker network, which `docker-compose.backend.yml` joins as `external` (never created, changed or removed by this repository), added by `make upd` and `make up` only while `API_PROXY_TARGET` is set; the checks and tests never use it. Production is unaffected: a build calls `API_URL` directly, which needs the backend's CORS, as plan 2's Decision 18 says.
- **RED,** two tests (FU) of `apiProxy` in `config/settings.test.ts` (`make test-file path=config/settings.test.ts`, `logs/proxy-red.log`): `apiProxy` missing. **GREEN:** `apiProxy` in `config/settings.ts`, `/api` to the target with `changeOrigin`, none when unset; `vite.config.ts`'s `server.proxy` uses it; same command `Tests 7 passed (7)` (`logs/proxy-green.log`).
- **Found on the way:** `make check` runs Vitest in a container that reads `.env`, so the developer's `API_URL` reached a unit test of the default address (`logs/proxy-check.log`: `expected 'http://localhost:5173' to be 'http://localhost:8000'`). `vitest.config.ts` now always gives the tests the default settings. `make check` then: one language-menu test timed out on a hover while the backend's whole stack loaded the machine (`logs/proxy-check-2.log`); again, `Tests 262 passed (262)` (`logs/proxy-check-3.log`).
- **Tried against the backend** (`fast-api-clean-template`, its seed data on): `make upd` joined the app's container to `fast-api-clean-template_default`; through the app's own address, `GET /api/v1/account/csrf-token/` answered 200 and `GET /api/v1/account/profile/` the backend's own 401, `{"detail":"Not authenticated"}`.
- **Full run,** with that `.secrets` in place and no edits during it: `make test-docker`: Vitest `Tests 331 passed (331)`, end to end `66 passed (11.8m)` (`logs/proxy-test-docker.log`).

## Deliberately out of scope

- API keys (WACC.D4): deferred, as above.
- Password reset by email, deleting one's account, profile pictures: the backend has them; their stories aren't written yet.
- Pointing the running app at the real backend (CORS for the app's address, the backend's cookie settings for `http://127.0.0.1:5173`): a check of its own, once the backend's local set-up allows it.

## Verification Plan

- Every step: its RED and GREEN, `make check`, `make test-docker`, each result recorded with its command (AGENTS.md Clause 12.3).
- Story counts copied from a full `make test-docker` into the stories file.

## Human checks

The human checks start here. Written out on 2026-12-31, after Step 7.

**Setup, once, in a terminal at the project's folder.** Starts the app in the background at http://127.0.0.1:5173, the fake API answering in the backend's shape (no backend needed):

```shell
make upd
```

Expect: `Container react-clean-example-app-1  Started`.

**Prepared material:** the fake API's two people, both with the password `ant.design`: **tony-stark** (email `tony@example.com`, an administrator) and **peter-parker** (`peter@example.com`, a user). Check 1 creates a third.

**Who may do what:** a visitor may sign up and log in, nothing else; a logged-in person sees and changes their own profile and password, and logs out.

1. **A visitor signs up, then logs in with the new account** (WACC.D1.VI.J1.A1, WACC.D1.VI.J2.A1).
   - **Why:** signing up creates the account but starts no session (the backend only starts one at login); each field's rule shows before typing, and a username another account has is refused at its field (409).
   1. In a private window (no one logged in), open http://127.0.0.1:5173/signup. Expect: "Create your account", four fields, each with its rule below it.
   2. Type the username `peter-parker`, the email `miles@example.com`, the phone number `0821000016` and the password `SpiderVerse2024!`, and click **Sign up**. Expect: under Username, "Username already exists."; the other three fields still filled in.
   3. Change the username to `miles-morales` and click **Sign up**. Expect: "Your account is ready." and a **Log in** link.
   4. Click **Log in**, type `miles-morales` and `SpiderVerse2024!`, and click **Log in**. Expect: the analysis dashboard, at http://127.0.0.1:5173/dashboard/analysis.
2. **Logging in by email, in any case; a wrong password and an unknown account read the same** (WACC.D1.VI.J2.A1).
   - **Why:** one field takes the username or the email; the screen never reveals which accounts exist (the backend's one 401 message for both).
   1. In a new private window, open http://127.0.0.1:5173/login, type `tony-stark` and `wrong-one`, and click **Log in**. Expect: "Invalid username or password."
   2. Type `nobody-here` and `wrong-one`, and click **Log in**. Expect: the same "Invalid username or password."
   3. Type `Tony@Example.COM` and `ant.design`, and click **Log in**. Expect: the analysis dashboard.
3. **A logged-out visit to a page lands back on it after logging in; logging out from the header** (WACC.D1.VI.J2.A2, WACC.D1.US.J1.A1).
   - **Why:** the pages behind the login stay closed, and the login page remembers where the visit was going (`?redirect=`).
   1. In a new private window, open http://127.0.0.1:5173/me/profile. Expect: the address http://127.0.0.1:5173/login?redirect=%2Fme%2Fprofile.
   2. Log in as `peter-parker` with `ant.design`. Expect: back at http://127.0.0.1:5173/me/profile, peter-parker's profile, "No description".
   3. Hover the avatar labelled **ProUser** at the top right and click **退出登录** ("log out"). Expect: the login page, at http://127.0.0.1:5173/login?redirect=%2Fme%2Fprofile (it remembers the page you logged out from).
   4. Open http://127.0.0.1:5173/me/profile again. Expect: sent to the login page again.
4. **Changing the password ends the session; the new one logs in** (WACC.D2.US.J3.A1).
   - **Why:** the backend ends every session at a password change, this one included; the two new passwords must match before anything is sent; a wrong current password is refused at its field (403).
   1. In a new private window, log in at http://127.0.0.1:5173/login as `peter-parker` with `ant.design`, then click **My password** in the menu. Expect: "Change your password", the new password's rule under its field.
   2. Type the current password `ant.design`, the new password `WebSlinger2024!`, and again `WebSlinger2025!`, and click **Change password**. Expect: under New password again, "The two new passwords differ."
   3. Change the current password to `wrong-one` and the second new one to `WebSlinger2024!`, and click **Change password**. Expect: under Current password, "Invalid password."
   4. Change the current password back to `ant.design` and click **Change password**. Expect: the login page, "Your password is changed. Please log in again."
   5. Log in as `peter-parker` with `WebSlinger2024!`. Expect: the analysis dashboard.
5. **A session that ended is said plainly** (WACC.D1.US.J1.A2).
   - **Why:** an expired session (5 minutes idle, or 8 hours after login, on the backend) must never look like a broken page. The fake API's session doesn't expire on its own, so this step stands in for the wait: it makes the fake API forget who is logged in, as an expired session would.
   1. In a new private window, log in as `tony-stark` with `ant.design`.
   2. Open the browser's developer tools (F12), **Application** → **Local storage** → http://127.0.0.1:5173, and set the key `fake-api:access` to `""` (two double quotes).
   3. Click **My profile** in the menu. Expect: the login page, its address ending `&ended=1`, and "Your session has ended. Please log in again."

**Simulated on 2026-12-31 (AGENTS.md Clause 9.10),** after the full run (`make test-docker`: Vitest `Tests 246 passed (246)`, end to end `61 passed (11.2m)`, `logs/plan4-step7-test-docker.log`), against the app `make upd` started, by `logs/plan4-step8-simulate.mjs`, one part per check, each in a fresh browser context: `docker compose -p react-clean-example exec -T app node /workspace/app/logs/plan4-step8-simulate.mjs c1` (to `c5`).
- **First run** (`logs/plan4-step8-simulate.log`): seven steps read "not shown". The fault was the script's, not the app's: Playwright's `isVisible()` doesn't wait, so it looked before the answer came (step 1.3's message read false, yet its Log in link was there to click). Fixed to wait up to 15 seconds.
- **Second run** (`logs/plan4-step8-simulate-2.log`): every step showed what its Expect line says.
- **Changed in the checks:** step 3.3 now names the exact address the log-out lands on.
- **How the script differs:** step 5.2 sets `fake-api:access` with a script, not by hand in the developer tools; step 1.1 looks for the title and one field's rule, not all four.
- **What it can't judge:** whether the pages look right, whether the checks read clearly, and whether each is worth the time. Each check proves at least one story and shows the running app in a browser, which the tests can't; none was removed.

Human checks end here.
