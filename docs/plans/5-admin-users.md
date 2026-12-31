# Plan 5: Admin users screens

**Status:** written and built on 2026-12-31 in Autonomous Work (the run that built plans 3 and 4), v0.6.0; its decisions taken by the Agentic AI as autopilot decisions P5-AD1 to P5-AD8, for the Human Designer to review; Steps 1 to 4 built, the human checks written out and simulated (Step 5), not yet run by the Human Designer; nothing committed.

**Use:** the people who run the platform find any account and look after it, and the screens offer each of them only what their role allows; the slice nearly every application needs after accounts.

## User stories

The stories are in [user-stories/5-admin-users-user-stories.md](user-stories/5-admin-users-user-stories.md) (`WADM`). This plan builds every one except WADM.D4.US.J4.A2, which plan 2 built.

## Research: the backend's contract

Read in the backend's code on 2026-12-31, at its commit `43548062e6d63f6623198b7bd5c0796e6858924d` (branch `feature/file-storage`), not run against.

- **Routes,** all under `/api/v1/users/` with a trailing slash, behind the session cookie (`src/app/base/inbound/http/users/`):
  - `GET /api/v1/users/?limit=20&offset=0&sorting_field=updated_at&sorting_order=desc`: `{"users": [...], "total", "limit", "offset"}`. Sort by `username`, `role`, `is_active`, `created_at` or `updated_at`, `asc` or `desc` (`core/queries/list_users.py:16-21`).
  - Each user: `id, username, email, phone_number, role, is_active, description, created_at, updated_at` (`core/queries/models/user.py:7-20`).
  - `POST /api/v1/users/` with `username, email, phone_number, password, role` (`user` or `admin`): 201, `{"id", "created_at"}`.
  - `PATCH /api/v1/users/{id}/profile/` with any of `username, email, phone_number, description` (`null` clears it): 200, the whole user.
  - `PUT /api/v1/users/{id}/password/` with `{"password"}`: 204, and every session of that account ends (`core/commands/set_user_password.py:91`).
  - `PUT` and `DELETE /api/v1/users/{id}/activation/`: 204; switching off ends the account's sessions (`core/commands/deactivate_user.py:87`).
  - `PUT` and `DELETE /api/v1/users/{id}/roles/admin/`: 204, a super admin's only.
- **Errors** `{"code", "message"}`: 403 "Not authorized." (any account the caller's role doesn't manage, themselves included), 404 "User not found.", 409 "Username already exists." and the like, 400 a field rule's message; writes need the CSRF token, like the account routes.
- **Roles** (`core/common/authorization/role_hierarchy.py:6-10`): a super admin manages admins and users, an admin manages users; nobody manages a super admin or themselves.
- **Seed data** (`scripts/seed_db.py:91-132`): ororo-munroe is the super admin; miles-morales, jean-grey and john-stewart are admins; eleven users.

## Autopilot decisions (2026-12-31), to review

Taken under the Human Designer's terms for this run: no questions, each decision written here.

- **P5-AD1, the platform roles live once, in `src/shared/auth/platformRoles.ts`** (WADM.D4.DV.J1.A1), as the backend keeps them in `base/core/common`: the accounts session asks it who is a platform admin (so upstream's `canAdmin` lets a super admin in), and the users module asks it which rows to offer actions on. It names the backend commit it was copied from. 7/10, against a copy in each module (3/10) or the users module owning it (the accounts session couldn't import it, 4/10).
- **P5-AD2, a new `users` module, its page at `/users` behind upstream's `canAdmin` rule.** The rule already means "a platform admin" (P4-AD5, now asked of P5-AD1), so the menu, the 403 in place and the module need no new access machinery. 7/10, against a module-provided access rule (new registry and layout code for one rule, 5/10).
- **P5-AD3, the users screens leave the field rules to the backend for now,** showing its 400 at the field through the shared reader (`src/shared/errors.ts`). The problem: the rules (username, email, phone number, password) live in the accounts module's domain, and modules may not import each other (`.dependency-cruiser.cjs`, `modules-apart`). Moving them to a shared kernel restructures plans 3 and 4's code, a choice for the review. The two new passwords must still match before anything is sent. 5/10; the stories' "checks the same field rules before sending" is marked *Partly*.
- **P5-AD4, the page reads the person's own role from the backend's profile** (`GET /api/v1/account/profile/`, its own adapter), kept in memory by TanStack Query, never from storage or the address (WADM.D4.US.J4.A1). A 403 on any action reloads the role and the table. 7/10.
- **P5-AD5, one page, a table with its actions in each row,** antd's `Table`, its forms in modals: create, edit, password; switching off, and taking admin rights away, ask to confirm first. 7/10.
- **P5-AD6, the fake API keeps its own list of accounts** (`fake-api:users.people`), seeded from the backend's seed data, plus tony-stark as super admin (the fake login `admin`, P4-AD7), and one switched-off account. It isn't joined to the accounts module's memory of profiles: an edit on `/users` doesn't show on `/me/profile`. Noted for the review. 5/10.
- **P5-AD7, the table only offers pages that exist,** through antd's pagination, 20 a page by default, its total from the backend.
- **P5-AD8, setting a password says the account's sessions end,** as the backend does since the story was written (`set_user_password.py:91`), not "carry on" as WADM.D2.US.J2.A3's second criterion says; the story's text is the backend's earlier behaviour.

## Proposed Changes

Each step: tests first, its RED seen, then its GREEN, then `make check`; `make test-docker` after the last.

### Step 1: the platform roles (WADM.D4.DV.J1.A1, A2)

- Tests first (FU), `src/shared/auth/platformRoles.test.ts`; then `platformRoles.ts`, and the accounts session asks it.
- **Built on 2026-12-31:** RED (`make test-file path=src/shared/auth/platformRoles.test.ts`, `logs/plan5-step1-red.log`): `Failed to resolve import "./platformRoles"`. GREEN: same command, `Tests 4 passed (4)`, `WADM.D4.DV.J1.A1: 3/3 (FU)`, `WADM.D4.DV.J1.A2: 1/1 (FU)` (`logs/plan5-step1-green.log`); the session's own list replaced by `isPlatformAdmin`; `make check`: `Tests 222 passed (222)` (`logs/plan5-step1-check.log`).

### Step 2: the table of accounts, for platform admins only (WADM.D1.US.J1.A1, A2)

- Tests first: the list use case (FU); the adapter against the fake API (FI); the module's routes (FU); the page (FI); end to end (FE): a super admin sees the table, a user gets the 403 page.
- Then the module: `domain/ManagedUser.ts`, `use-cases/UsersGateway.ts`, `listUsers.ts`, `infra/usersApi.ts`, `presentation/UsersPage.tsx`, `main/` (routes, messages, fake API), listed in `src/main/modules.ts`.
- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/users`, `logs/plan5-step2-red.log`): `./index`, `./listUsers` and `../main/fakeApi` missing; `make test-docker-file path=e2e/users` (`logs/plan5-step2-e2e-red.log`): `2 failed`, no Users menu item, and `/users` not a page. GREEN: the module as listed; its tests answer the accounts module's profile route themselves (a module's tests may not import another module). `vitest run src/modules/users src/main` then showed `src/main/modules.test.ts` pinning the old list, moved with it (`logs/plan5-step2-green.log`); `make check`: `Tests 225 passed (225)` (`logs/plan5-step2-check.log`); `make test-docker-file path=e2e/users`: `2 passed (30.4s)` (`logs/plan5-step2-e2e.log`).

### Step 3: creating, correcting and setting a password (WADM.D2.US.J2.A1, A2, A3)

- Tests first: the use cases (FU), the adapter (FI), the page's forms (FI).
- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/users`, `logs/plan5-step3-red.log`): `./lookAfterUsers` and `../use-cases/Refused` missing; the page's three form tests failed, no "New account", "Edit bruce-wayne" or "Set password for bruce-wayne" button. GREEN: `use-cases/Refused.ts` (a copy of the accounts module's, P5-AD3), `lookAfterUsers.ts` (createUser, updateUser sending only changed fields, setPassword), the port's three writes, the adapter's (404 → "This account no longer exists.", 403 → "You don't have access to this.", anything else through the shared reader), `presentation/UserForms.tsx` (three modals), the page's button and row actions. Same command: `Tests 19 passed (19)` (`logs/plan5-step3-green.log`); `make check`: `Tests 231 passed (231)` (`logs/plan5-step3-check.log`).

### Step 4: switching off and on, admin rights, and actions by role (WADM.D2.US.J2.A4, A5, WADM.D3.US.J3.A1, A2, WADM.D4.US.J4.A1)

- Tests first: which actions a row offers (FU), the adapter (FI), the page (FI), and a 403 reloading the role (FI); end to end (FE): a super admin takes an admin's rights away.
- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/users`, `logs/plan5-step4-red.log`): `./actionsOn` missing, `usersApi.setActive is not a function`, `usersApi.setAdmin is not a function`, and the page's four new tests found no such buttons: `Tests 7 failed | 19 passed (26)`. GREEN: `use-cases/actionsOn.ts`, the port's and adapter's `setActive` and `setAdmin`, the row's actions by role (switching off and taking admin rights ask first, antd's `Popconfirm`), and a refusal above the table, after which the table and my role are asked for again. Same command: `Tests 31 passed (31)` (`logs/plan5-step4-green.log`); `make check`: `Tests 236 passed (236)` (`logs/plan5-step4-check.log`). The end-to-end journey test, written with the GREEN: `make test-docker-file path=e2e/users`: `3 passed (45.7s)` (`logs/plan5-step4-e2e.log`).

### Step 5: the human checks, simulated

## Deliberately out of scope

- Search (`GET /api/v1/users/search/`): no story asks for it yet.
- The field rules before sending (P5-AD3).

## File Summary

- New: `src/shared/auth/platformRoles.ts`, `src/modules/users/` (all layers), `e2e/users/`.
- Changed: `src/modules/accounts/main/session.ts` (asks the platform roles), `src/main/modules.ts` (lists the module).

## Verification Plan

- Automated: `make check` (Biome, tsc, `antd lint ./src`, dependency-cruiser, unit tests), then `make test-docker` (every unit, integration and end-to-end test).

## Human checks

The human checks start here. Written out on 2026-12-31, after Step 4.

**Setup, once, in a terminal at the project's folder.** Starts the app in the background at http://127.0.0.1:5173, the fake API answering in the backend's shape (no backend needed):

```shell
make upd
```

Expect: `Container react-clean-example-app-1  Started`.

**Prepared material:** the fake API's 16 accounts (`src/modules/users/main/fakeApi.ts`): the backend's seed people, among them **ororo-munroe** (super admin), **miles-morales**, **jean-grey** and **john-stewart** (admins), and **scott-summers**, a user switched off. Two of them can log in, both with the password `ant.design`: **admin** is tony-stark, a super admin; **user** is peter-parker, a user.

**Who may do what:** a super admin looks after admins' and users' accounts and gives and takes admin rights; an admin looks after users' accounts only; a user doesn't see the screens; nobody looks after a super admin's account.

1. **A user never sees the users screens** (WADM.D1.US.J1.A2).
   - **Why:** the screens hide what a role can't do; the backend's 403 stays the real guard.
   1. In a private window, open http://127.0.0.1:5173/login, type `peter-parker` and `ant.design`, and click **Log in**. Expect: the analysis dashboard, and no **Users** item in the menu on the left.
   2. Open http://127.0.0.1:5173/users. Expect: the address stays, and the page reads "Sorry, you are not authorized to access this page."; no table of accounts.
2. **A super admin sees every account, a page at a time, sorted as chosen** (WADM.D1.US.J1.A1).
   - **Why:** a platform admin finds the account to look after; 20 a page, most recently changed first, unless sorted otherwise.
   1. In a new private window, log in at http://127.0.0.1:5173/login as `tony-stark` with `ant.design`, then click **Users** in the menu. Expect: "Accounts", "16 accounts" under the table, and scott-summers at the top (Last changed "Dec 16, 2026"), its state **Off**.
   2. Click the **Username** column's title. Expect: bruce-wayne first, then charles-xavier, then danny-rand.
3. **Only the actions my role allows, row by row** (WADM.D2.US.J2.A5, WADM.D4.US.J4.A1).
   - **Why:** tony-stark is a super admin: he looks after admins and users, and nobody looks after a super admin's account, his own included.
   1. Still as tony-stark on http://127.0.0.1:5173/users, look at the **Actions** column. Expect: no buttons on ororo-munroe's row or tony-stark's; **Edit**, **Password**, **Switch off** and **Take admin rights** on miles-morales's; **Edit**, **Password**, **Switch off** and **Make admin** on bruce-wayne's.
4. **Creating an account** (WADM.D2.US.J2.A1).
   - **Why:** someone can be given access without signing up; a username in use is refused at its field (409); `admin` is offered because tony-stark is a super admin.
   1. Click **New account**. Type the username `peter-parker`, the email `kamala@example.com`, the phone number `0821000117`, the password `MsMarvel2024!x` twice; open **Role**. Expect: **User** and **Admin** offered. Leave **User**, and click **Create**. Expect: under Username, "Username already exists."
   2. Change the username to `kamala-khan` and click **Create**. Expect: the form closes and "17 accounts" under the table.
5. **Correcting an account, and setting its password** (WADM.D2.US.J2.A2, WADM.D2.US.J2.A3).
   - **Why:** only the changed fields are sent; setting a password ends the account's sessions, as the backend does (P5-AD8).
   1. On bruce-wayne's row, click **Edit**, type `The night watch.` in Description, and click **Save**. Expect: the row's description reads "The night watch."
   2. On bruce-wayne's row, click **Password**, type `DarkKnight2024!` in New password and `DarkKnight2025!` in New password again, and click **Set password**. Expect: under New password again, "The two passwords differ."
   3. Change New password again to `DarkKnight2024!` and click **Set password**. Expect: "bruce-wayne's password is set, and their sessions have ended."
6. **Taking admin rights away, and switching an account off and on** (WADM.D3.US.J3.A1, WADM.D3.US.J3.A2, WADM.D2.US.J2.A4).
   - **Why:** both ask first, and say what they do.
   1. On miles-morales's row, click **Take admin rights**. Expect: "Take admin rights from miles-morales?". Click **Take away**. Expect: the row's role reads **User**, and **Make admin** is offered.
   2. On miles-morales's row, click **Make admin**. Expect: the role reads **Admin** again.
   3. On miles-morales's row, click **Switch off**. Expect: "Once off, they can't log in, every session they have ends at once, and their API keys are revoked." Click **Switch off** in that box. Expect: the row's state reads **Off**, and **Switch on** is offered.
   4. Click **Switch on**. Expect: the state reads **On**.

**Simulated on 2026-12-31 (AGENTS.md Clause 9.10),** after a full run with no edits during it (`make test-docker`: Vitest `Tests 302 passed (302)`, end to end `64 passed (11.9m)`, `logs/plan6-step3-test-docker.log`, which also held plan 6's first three steps), against the app `make upd` started, by `logs/plan5-step5-simulate.mjs`: `docker compose -p react-clean-example exec -T app node /workspace/app/logs/plan5-step5-simulate.mjs c1` (and `c2-6`, checks 2 to 6 in one window, as written).
- **First run** (`logs/plan5-step5-simulate.log`): checks 1 to 5.2 as expected; then a click timed out at step 5.3. Run again twice, it didn't happen; its cause wasn't found. The script now saves a screenshot when it stops.
- **Recorded run** (`logs/plan5-step5-simulate-2.log`): every step showed what its Expect line says.
- **Changed in the checks:** step 2.1 gives the date as the app shows it in English, "Dec 16, 2026"; step 2.3 (choosing 10 a page) was removed before the run: antd shows its page-size choice only past 50 rows.
- **How the script differs:** none in what it does; it reads each row's buttons and text rather than looking.
- **What it can't judge:** whether the page looks right, whether the checks read clearly, and whether each is worth the time.

Human checks end here.
