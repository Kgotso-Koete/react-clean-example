# Plan 6: Organization screens

**Status:** written and built on 2026-12-31 in Autonomous Work (the run that built plans 3 to 5), v0.7.0; its decisions taken by the Agentic AI as autopilot decisions P6-AD1 to P6-AD8, for the Human Designer to review; Steps 1 to 5 built, the human checks written out and simulated (Step 6), one fault found and fixed at the Human Designer's request (Step 7); nothing committed.

**Use:** people who work together share an organization, invite each other, and look after who is in it, each offered only what their organization role allows; the organization-scoped slice nearly every application needs.

## User stories

The stories are in [user-stories/6-organizations-user-stories.md](user-stories/6-organizations-user-stories.md) (`WORG`).

## Research: the backend's contract

Read in the backend's code on 2026-12-31, at its commit `43548062e6d63f6623198b7bd5c0796e6858924d`, not run against. Paths are under `src/app/modules/organizations/inbound/http/private_api/` (PA) and `core/`.

- **Routes,** all under `/api/v1/organizations/`, behind the session cookie; writes need the CSRF token:
  - `GET /api/v1/organizations/?limit=20&offset=0&sorting_field=created_at&sorting_order=desc` (or `name`): `{"organizations": [{id, name, description, role, member_count, created_at, images}], total, limit, offset}`.
  - `POST /api/v1/organizations/` `{name, description}`: 201, `{id, name, description, created_at, images}`; the creator is its owner.
  - `PATCH /api/v1/organizations/{id}/` `{name?, description?}`: 200; `DELETE`: 204.
  - `GET /api/v1/organizations/{id}/members/` (`sorting_field` `created_at` or `role`, ascending by default): `{"members": [{membership_id, username, role, accepted_at, expires_at, created_at}], member_count, total, limit, offset}`; pending and expired invitations are rows too; `member_count` counts accepted members only.
  - `POST …/{id}/members/` `{username, role}`: 201, `{membership_id, expires_at}`.
  - `PATCH …/{id}/members/{membership_id}/` `{role}`: 204; `DELETE`: 204, which removes a member, cancels an invitation, or, on one's own row, leaves.
  - `GET /api/v1/organizations/invitations/`: `{"invitations": [{membership_id, organization_id, organization_name, organization_description, role, invited_by_username, created_at, expires_at}], …}`, pending and unexpired only.
  - `POST …/{id}/members/{membership_id}/accept/` and `…/decline/`: 204.
  - There is no route for one organization: its page finds it in my list.
- **Roles** `owner` > `admin` > `member`: edit and invite need admin; delete needs owner; only an owner grants `owner`, or changes or removes an owner; the last accepted owner can't be removed, demoted or leave.
- **Errors** `{"code", "message"}`: 404 "Organization not found." for anyone without an accepted membership (a pending invitee too), so an organization one doesn't belong to looks as if it doesn't exist; 404 "No active user with that username."; 409 "This user is already a member or has a pending invitation."; 409 "The organization's last owner cannot be removed or demoted."; 410 "This invitation has expired." (accept); 403 "Not authorized.".
- **Invitations:** by username, no token; 7 days by default; an invitation has no status field: pending is `accepted_at` null and `expires_at` ahead, expired is `expires_at` past, accepted is `accepted_at` set.
- **Name rules:** 1 to 100 characters of letters, digits, spaces, `_` and `-`, starting and ending with a letter or digit, never two separators in a row; the description 1 to 1000 characters.
- **Seed data** (`modules/organizations/main/seed.py:95-181`): Avengers (`a0000000-0000-4000-8000-000000000001`, owner tony-stark, admin natasha-romanoff, member peter-parker, bruce-wayne pending, diana-prince expired), X-Men (owner charles-xavier), Defenders (owner jessica-jones), Daily Bugle (owner peter-parker).

## Autopilot decisions (2026-12-31), to review

- **P6-AD1, the organization roles live once, in the organizations module's domain** (`domain/organizationRoles.ts`, WORG.D5.DV.J1.A1): only this module uses them, and they never reference the platform roles. 7/10, against `src/shared/` (no other module needs them, 5/10).
- **P6-AD2, a new `organizations` module with three pages:** `/organizations` (my organizations, and creating one), `/organizations/:id` (one organization: its details and members), `/invitations` (my invitations). 7/10.
- **P6-AD3, an organization's page finds it in my list** (up to 1000, sorted by name), since the backend has no route for one; not in it means "not found", the same page whether it doesn't exist or I'm not in it (WORG.D1.US.J2.A1). 6/10; a route for one organization would be the backend's change.
- **P6-AD4, a row's state (accepted, pending, expired) is worked out from its dates** in the domain, as the backend leaves it. 8/10.
- **P6-AD5, the field rules for an organization's name and description are the module's own,** checked before sending; they repeat the backend's, as the accounts module's do. 7/10.
- **P6-AD6, my role in an organization comes from my list** (`role`), kept in memory by TanStack Query; a 403 reloads it (WORG.D5.OM.J4.A1). 7/10.
- **P6-AD7, the fake API keeps its own organizations,** seeded from the backend's, plus a fake-only organization, the Justice League (owner diana-prince), with a pending invitation for peter-parker (the fake login `user`), so accepting can be tried; not joined to the users module's accounts. 5/10.
- **P6-AD8, my own row is found by my username** in the members list (the backend doesn't send my membership id), my username read from the backend's profile. 6/10.

### Left open, for the review (2026-12-31)

- **A refused field's message stays under the corrected value in the other forms** (signing up, logging in, changing the password, the users screens' forms, inviting a member): the fault Step 7 fixed on the organizations page, in the same pattern elsewhere.
- **Creating an organization doesn't open it:** WORG.D1.US.J1.A1 says success opens the new organization; the page closes the form and refreshes the list instead.
- **The stories file's status columns** (`user-stories/6-organizations-user-stories.md`) aren't filled in yet; the counts are in `logs/plan6-step5-test-docker.log`, and per story in this plan's build records.
- **Accepting an expired invitation (410)** has no test (Step 5).
- **The fake API's organizations aren't joined to the users module's accounts** (P6-AD7), and only the fake logins' usernames can be invited.
- **Nothing has run against the real backend.**

## Proposed Changes

Each step: tests first, its RED seen, then its GREEN, then `make check`; `make test-docker` after the last.

### Step 1: the organization roles (WORG.D5.DV.J1.A1)

- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/organizations`, `logs/plan6-step1-red.log`): `Failed to resolve import "./organizationRoles"`. GREEN: `domain/organizationRoles.ts` (`allows`, `rolesGivenBy`, `actsOn`); same command `Tests 4 passed (4)` (`logs/plan6-step1-green.log`).

### Step 2: my organizations, and creating one (WORG.D1.OM.J1.A1, WORG.D1.US.J1.A1)

- **Built on 2026-12-31:** RED (same command, `logs/plan6-step2-red.log`): `./organizationFields`, `./myOrganizations`, `./index` and `../main/fakeApi` missing. The declaration's test first asked for all three pages; it now asks for each step's page as it's built, so no page is a stub. GREEN: the field rules, `listMine` and `createOrganization`, the port and adapter, the fake API (every route), `OrganizationsPage` and its route, the module listed in `src/main/modules.ts`. `vitest run src/modules/organizations src/main/modules.test.ts`: `Tests 17 passed (17)` (`logs/plan6-step2-green.log`); `make check`: `Tests 247 passed (247)` (`logs/plan6-step2-check.log`).
- **Menu icons:** the layout knows a fixed set of icons (`src/main/layout/icons.ts`); the users and password pages' `team` and `lock` weren't among them, so those items showed none. They now use `idcard` and `setting`, and organizations `project`.

### Step 3: one organization's page, its members, and not found for outsiders (WORG.D3.OM.J3.A1, WORG.D1.US.J2.A1, WORG.D5.OM.J4.A1)

- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/organizations`, `logs/plan6-step3-red.log`): `./Member`, `./oneOrganization` and `../main/OrganizationRoute` missing. GREEN: `domain/Member.ts` (a row's state from its dates, P6-AD4), `findOrganization` (in my list, else "not found", P6-AD3) and `listMembers`, the adapter's `members`, `OrganizationPage` (the organization, my role, its members; the app's own 404 text for an outsider) and its route, `/organizations/:id`, out of the menu. Same command: `Tests 21 passed (21)` (`logs/plan6-step3-green.log`); `make check`: `Tests 251 passed (251)` (`logs/plan6-step3-check.log`).
- **A lesson about the full run:** plan 5's `make test-docker` (`logs/plan5-step4-test-docker.log`: Vitest `Tests 281 passed (281)`, end to end `62 passed`, `2 flaky`, so it failed) ran while Steps 1 to 3 of this plan were being written. Its app serves the working tree, so each edit reloaded it under the tests; the two flaky tests were early shell tests that log in. The next full run was started with no edits until it ended.

### Step 4: looking after the organization and its members (WORG.D1.OM.J1.A2, A3, WORG.D2.OM.J2.A1, A2, WORG.D3.OM.J3.A2 to A6)

- **Built on 2026-12-31:** RED (`docker compose -p react-clean-example run --rm --no-deps -T app vitest run src/modules/organizations`, `logs/plan6-step4-red.log`): `./lookAfterOrganization` missing; `organizationsApi.invite`, `changeRole`, `update` and `myUsername` not functions; the page's seven new tests found no such buttons. GREEN: `use-cases/lookAfterOrganization.ts` (`organizationActions`, `memberActions`, `updateOrganization`, `invite`), the port's and adapter's writes (invite's 409 and unknown username at the username field; the last owner's 409 as "Make someone else an Owner first."), `presentation/OrganizationScreen.tsx` (the page with its controls; removing, cancelling, leaving and deleting ask first, deleting asks for the name), the route wiring them. Same command: `Tests 38 passed (38)` (`logs/plan6-step4-green.log`); `make check`: `Tests 257 passed (257)` (`logs/plan6-step4-check.log`).

### Step 5: my invitations (WORG.D2.US.J3.A1 to A3)

- **Built on 2026-12-31:** RED (same command, `logs/plan6-step5-red.log`): `../main/InvitationsRoute` missing, and no `/invitations` route. The same run's Step 2 test of creating an organization timed out once, waiting for its Create button to settle; it passed in every run before and after, and is noted as flaky. GREEN: the port's and adapter's `invitations`, `accept` and `decline`, `InvitationsPage` and its route, `/invitations` in the menu. Same command: `Tests 42 passed (42)`, every WORG story with its tests (`logs/plan6-step5-green.log`); `make check`: `Tests 258 passed (258)` (`logs/plan6-step5-check.log`). The end-to-end journey tests (FE), written after the GREEN, so never seen red: `make test-docker-file path=e2e/organizations`: `2 passed (40.5s)` (`logs/plan6-step5-e2e.log`).
- **Not covered by a test:** accepting an invitation that expired meanwhile (410): the fake logins have no expired invitation of their own; the adapter passes the backend's message through, "This invitation has expired."

### Step 6: the human checks, simulated

- **Simulated on 2026-12-31;** the record is at the end of the human checks. It found one fault, check 4.2, fixed below.

### Step 7: fixing check 4.2, creating after a refused name (WORG.D1.US.J1.A1)

- **Asked for by the Human Designer on 2026-12-31** ("Please fix", then "Work autonomously").
- **The first fault: the refused name's message stayed under the corrected name.** The page sets a field's message by hand when the use case refuses it, and the fields have no antd rules that would check them again while typing. RED, an integration test (FI), "clears the name's message once the name is changed" (`make test-file path=src/modules/organizations/presentation/OrganizationsPage.int.test.tsx`, `logs/plan6-fix-red.log`): `expect(element).not.toBeInTheDocument()`, the message still found. GREEN: the form's `onValuesChange` clears each changed field's message; same command `Tests 3 passed (3)` (`logs/plan6-fix-green.log`); `make check`: `Tests 258 passed (258)` (`logs/plan6-fix-check.log`).
- **The second fault: the second Create couldn't be clicked by its name.** A probe repeated checks 4.1 and 4.2 in fresh browsers against the app `make upd` started, printing Playwright's whole error (`docker compose -p react-clean-example exec -T app node /workspace/app/logs/plan6-fix-probe.mjs 20`, `logs/plan6-fix-probe.log` and `logs/plan6-fix-probe-2.log`): 4 of 20 rounds found no button named "Create". A name refused before sending turns `sending` on and off within a frame; antd's spinner then starts its closing animation from a width already 0, so the animation never ends, and its hidden icon (`aria-label="loading"`) stays in the button, whose name becomes "loading Create". A click by the button's look still created the organization, so a sighted person wouldn't notice; a screen reader would, and so does any test that finds the button by name. RED, an integration test (FI), "shows no spinner for a name refused before sending", watching the dialog for the spinner from the click on (same command, `logs/plan6-fix-red-2.log`): `expected true to be false`. GREEN: the button's spinner waits 100 ms (antd's loading delay, `loading={{ delay: 100 }}`), so a spinner switched off before then never shows; same command `Tests 4 passed (4)` (`logs/plan6-fix-green-2.log`); `make check`: `Tests 258 passed (258)` (`logs/plan6-fix-check-2.log`). The probe again, 20 rounds (`logs/plan6-fix-probe-3.log`): no round failed at Create.
- **Full run, with no edits to `src/` or `e2e/` during it:** `make test-docker`: Vitest `Tests 325 passed (325)`, end to end `66 passed (11.9m)`, WORG.D1.US.J1.A1 `5/5 (FU), 4/4 (FI)` (`logs/plan6-fix-test-docker.log`).
- **Not a fault of the app:** in 2 of the probe's 40 rounds the click on **Organizations** came while the menu was still opening the Dashboard submenu after logging in, and landed on **AI Assistant** (screenshot `logs/plan6-fix-probe-11.png`). A person waits for the menu to settle.
- **The same first fault is in every other form** that sets a refused field's message by hand: signing up, logging in, changing the password, the users screens' forms, and inviting a member. Fixing those is for the Human Designer to decide; it's in "Left open".

## Deliberately out of scope

- Search, the membership export, images, documents and visibility: no story here asks for them.

## File Summary

- New: `src/modules/organizations/` (all layers), `e2e/organizations/`.
- Changed: `src/main/modules.ts` (lists the module), `src/main/modules.test.ts`.

## Verification Plan

- Automated: `make check`, then `make test-docker`.

## Human checks

The human checks start here. Written out on 2026-12-31, after Step 5.

**Setup, once, in a terminal at the project's folder.** Starts the app in the background at http://127.0.0.1:5173, the fake API answering in the backend's shape (no backend needed):

```shell
make upd
```

Expect: `Container react-clean-example-app-1  Started`.

**Prepared material:** the fake API's organizations (`src/modules/organizations/main/fakeApi.ts`), from the backend's seed. Two people can log in, both with the password `ant.design`:
- **tony-stark** (the fake login `admin`): the Avengers' owner, in no other organization.
- **peter-parker** (`user`): a member of the Avengers, X-Men and Defenders, the Daily Bugle's owner, and invited to the Justice League as an Admin.

The Avengers have natasha-romanoff (admin), bruce-wayne (invited, pending) and diana-prince (invited, expired).

**Who may do what:** a member sees the members and may leave; an admin also edits, invites, and changes or removes members and admins; an owner also deletes the organization and acts on owners; the last owner can't leave or be removed.

1. **A member sees their organizations, and who is in one, and may only leave** (WORG.D1.OM.J1.A1, WORG.D3.OM.J3.A1, WORG.D3.OM.J3.A6, WORG.D5.OM.J4.A1).
   - **Why:** my role in each comes from the backend; a member is offered nothing but leaving, on their own row.
   1. In a private window, log in at http://127.0.0.1:5173/login as `peter-parker` with `ant.design`, then click **Organizations** in the menu. Expect: "My organizations", "4 organizations"; the Daily Bugle's role reads **Owner**, the others' **Member**.
   2. Click **Avengers**. Expect: "My role: Member", "3 members"; five rows: tony-stark (Owner), natasha-romanoff (Admin), peter-parker (Member), bruce-wayne ("Pending, until" a date a week ahead), diana-prince ("Expired"); no **Invite**, **Edit** or **Delete** button, and a **Leave** button on peter-parker's row only.
2. **An organization I'm not in looks as if it doesn't exist** (WORG.D1.US.J2.A1).
   - **Why:** organizations stay private from each other; peter-parker is only invited to the Justice League, so it isn't his to see yet.
   1. Still as peter-parker, open http://127.0.0.1:5173/organizations/a0000000-0000-4000-8000-000000000005. Expect: "Sorry, the page you visited does not exist."; the name Justice League nowhere on the page.
3. **Accepting an invitation** (WORG.D2.US.J3.A1, WORG.D2.US.J3.A2).
   - **Why:** I see what I'm asked to join before I join it.
   1. Click **Invitations** in the menu. Expect: one row: Justice League, "Heroes from another universe.", Role offered **Admin**, Invited by **diana-prince**, and its expiry date.
   2. Click **Accept**. Expect: "No invitations".
   3. Open http://127.0.0.1:5173/organizations/a0000000-0000-4000-8000-000000000005 again. Expect: "Justice League", "My role: Admin", "2 members".
4. **Creating an organization** (WORG.D1.US.J1.A1).
   - **Why:** the name's rules are checked before anything is sent; the creator is its owner.
   1. Click **Organizations**, then **New organization**. Type the name `Four!` and the description `A family of explorers.`, and click **Create**. Expect: under Name, "Letters, digits, spaces, _ and - only."
   2. Change the name to `Fantastic Four` and click **Create**. Expect: "6 organizations", and Fantastic Four's role **Owner**.
5. **The owner looks after the Avengers** (WORG.D1.OM.J1.A2, WORG.D2.OM.J2.A1, WORG.D2.OM.J2.A2, WORG.D3.OM.J3.A2, WORG.D3.OM.J3.A3, WORG.D3.OM.J3.A5).
   - **Why:** an owner may do everything but leave as the last owner, which the backend refuses (409).
   1. In a new private window, log in at http://127.0.0.1:5173/login as `tony-stark` with `ant.design`, and open http://127.0.0.1:5173/organizations/a0000000-0000-4000-8000-000000000001. Expect: "My role: Owner", and **Edit**, **Invite** and **Delete** buttons.
   2. Click **Invite**, type `peter-parker`, and click **Send invitation**. Expect: under Username, "This user is already a member or has a pending invitation."
   3. Change the username to `miles-morales` and click **Send invitation**. Expect: a new row, miles-morales, "Pending, until" a date a week ahead.
   4. On natasha-romanoff's row, click **Change role**, choose **Member**, and click **Save**. Expect: her role reads **Member**.
   5. On bruce-wayne's row, click **Cancel invitation**, then **Cancel invitation** in the box that asks. Expect: his row is gone.
   6. On peter-parker's row, click **Remove**, then **Remove** in the box that asks. Expect: his row is gone, and "2 members".
   7. On tony-stark's row, click **Leave**. Expect: "You'll need a new invitation to come back." Click **Leave the organization**. Expect: "Make someone else an Owner first.", and every row still there.
6. **Deleting an organization** (WORG.D1.OM.J1.A3).
   - **Why:** it can't be undone, so it asks for the name first.
   1. Still as tony-stark on the Avengers' page, click **Delete**. Expect: "This can't be undone: every membership and invitation goes with it."
   2. Type `Avengers` in "Type the organization’s name", and click **Delete for good**. Expect: "My organizations", and no Avengers in the list, which reads "No data".

**Simulated on 2026-12-31 (AGENTS.md Clause 9.10),** after a full run with no edits during it (`make test-docker`: Vitest `Tests 323 passed (323)`, end to end `66 passed (12.8m)`, `logs/plan6-step5-test-docker.log`), against the app `make upd` started, by `logs/plan6-step6-simulate.mjs`: `docker compose -p react-clean-example exec -T app node /workspace/app/logs/plan6-step6-simulate.mjs peter` (checks 1 to 4), then `tony` (checks 5 and 6). Record: `logs/plan6-step6-simulate.log`.
- **As expected:** checks 1 to 3, 4.1, and 5 and 6.
- **Simulated again on 2026-12-31, after Step 7's fix and its full run:** checks 1 to 4 (`... plan6-step6-simulate.mjs peter`, `logs/plan6-fix-simulate.log`), all as expected, 4.2 included: "6 organizations", and Fantastic Four's role **Owner**.
- **A fault, fixed in Step 7:** check 4.2. After the name `Four!` was refused, `Fantastic Four` was typed, and the **Create** button couldn't be clicked: Playwright waited 30 seconds for it (screenshot `logs/plan6-step6-peter.png`). The page's own integration test of the same steps timed out the same way once in Step 5's RED run, and passed in every other run. Its cause wasn't found. The screenshot also shows a second fault: the refused name's message stays under the corrected name until the next submit.
- **Changed in the checks:** check 1.2 has five rows, not six; check 6.2 expects antd's "No data" for the empty list.
- **What it can't judge:** whether the pages look right, whether the checks read clearly, and whether each is worth the time.

Human checks end here.
