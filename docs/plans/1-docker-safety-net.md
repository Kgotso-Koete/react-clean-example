# Plan 1: Docker-first, and a safety net before Umi is replaced

**Status:** proposed, not started (2026-12-04). Nothing built.

## Goal

A developer can run, check, test, edit and commit this frontend with only Docker, make, git and the pre-commit tool on their machine, never npm; and every page the template ships is pinned by an end-to-end test that knows nothing about Umi, so plan 2 can replace Umi underneath without breaking a page silently.

## User stories

The stories are in `docs/plans/user-stories/1-docker-safety-net-user-stories.md` (feature code `WFND`, actor DV developer). This plan never copies them; it cites them by ID.

## Where this plan sits

This repository is a fork of https://github.com/ant-design/ant-design-pro, becoming the frontend for https://github.com/Kgotso-Koete/fastapi-clean-example. The rebuild is split into plans, each committed on its own after its human checks (decided 2026-12-04):

1. Docker-first and the safety net (this plan)
2. Replace Umi with our own wiring (Vite, React Router, react-intl, our own API client, MSW)
3. Modules and DDD layers (registrable modules, per-module tests, boundary rules, `DISPLAY_DEMO_PAGES`)
4. Account screens (`WACC`)
5. Admin users screens (`WADM`)
6. Organization screens (`WORG`)
7. Security in the browser (`WSEC`), last, as the backend's plan 17 builds its browser-facing step

Then the production-readiness roadmap (`docs/plans/0-production-readiness-roadmap.md`), the last set of changes before the app ships (decided 2026-12-07).

## Decisions (each taken by the human maintainer, one at a time, AGENTS.md 4.10)

- **Docker-first goes all the way** (2026-12-04). The app, Vitest, Playwright, Biome, the TypeScript check and `npx antd lint ./src` all run in containers through make; VS Code works inside a Dev Container; no npm on the developer's machine, ever. The reason: the backend runs with `make upd`, and a developer shouldn't have to wrestle a JavaScript toolchain before trying the template.
- **Keep every upstream page and component, and pin each one** (2026-12-04). This repository is also a component library (AGENTS.md 3.1). A later `DISPLAY_DEMO_PAGES` setting (plan 3) hides demo pages; nothing is deleted.
- **Git hooks by the Python pre-commit tool** (2026-12-04), as in the backend (https://github.com/pre-commit/pre-commit): `make check` before each commit, `make test-docker` before each push, both in Docker. husky can't stay: its `prepare` step needs npm on the machine.
- **How plan 1 fits TDD** (2026-12-04). Docker work: the RED is the real make command failing before it exists (no such target, no image); the GREEN is the same command doing its job in Docker. Safety-net end-to-end tests (FE) pin behaviour that already exists, so they are expected to pass the first time they run; nothing is broken to watch them fail (AGENTS.md 2.1). Developer human checks confirm the rest.
- **Story IDs on tests: each runner's own tags** (2026-12-04). Playwright's `tag` option now; Vitest's equivalent is checked against its docs in plan 3. A small reporter prints passed/run per story at the end of a run.

## Reference

- The backend's Makefile, `docker-compose.yml`, `docker-compose.test.yml`, `scripts/makefile/docker_env.sh` and `.pre-commit-config.yaml` (https://github.com/Kgotso-Koete/fastapi-clean-example), mirrored target for target where they fit: `upd`, `up`, `down`, `ps`, `logs`, `check`, `test-docker`, `test-docker-file path=`, a throwaway test stack in its own compose project, and every compose call with `-p`.
- Playwright Docker image: https://playwright.dev/docs/docker#image-tags ("it is recommended to always pin your Docker image to a specific version"; the image version must match `@playwright/test`, or Playwright "will be unable to locate browser executables"). Recommended flags `--init` and, for Chromium, `--ipc=host`: https://playwright.dev/docs/docker#recommended-docker-configuration. Runs as root by default, which the page accepts for trusted end-to-end tests: https://playwright.dev/docs/docker#run-the-image.
- Playwright tags: https://playwright.dev/docs/test-annotations#tag-tests ("tags must start with `@`"; filter with `--grep`).
- Playwright reporters: `TestCase.tags` https://playwright.dev/docs/api/class-testcase#test-case-tags; `onTestEnd(test, result)` https://playwright.dev/docs/api/class-reporter#reporter-on-test-end; several reporters at once https://playwright.dev/docs/test-reporters#multiple-reporters; errors thrown in a custom reporter are swallowed, per https://playwright.dev/docs/api/class-reporter.
- Playwright web server: `reuseExistingServer` https://playwright.dev/docs/test-webserver#configuring-a-web-server ("If `true`, it will re-use an existing server").
- Faking another site's request: https://playwright.dev/docs/network#handle-requests; aborting: https://playwright.dev/docs/network#abort-requests. Failing on any unexpected outside request isn't a built-in feature (not stated in the docs); it's built from a catch-all route.
- Dev Containers: https://containers.dev/implementors/json_reference/#compose-specific (`dockerComposeFile` and `service` required with Compose); https://code.visualstudio.com/docs/devcontainers/create-dev-container#_use-docker-compose ("The `service` property indicates which service ... VS Code should connect to, not which service should be started"); extensions under `customizations.vscode.extensions`.
- Vitest browser mode: https://vitest.dev/guide/browser/#configuration (`provider: playwright()`); the browsers must be installed for CI runs (https://vitest.dev/guide/browser/#manual-installation).
- Compose `!reset`, to publish no ports in the test stack: https://docs.docker.com/reference/compose-file/merge/#reset-value.

## Deliberately out of scope

- Replacing Umi, MSW, our own API client (plan 2); modules, layers, boundary rules, `DISPLAY_DEMO_PAGES`, Vitest story tags (plan 3).
- Removing, rewriting or "fixing" any upstream page, component or test (AGENTS.md 3.1, 3.4). Upstream's 8 Vitest tests, counted as unit tests (FU) until plan 3 separates unit from integration tests, and its one Playwright end-to-end test (FE), `e2e/login.spec.ts`, run as they are.
- Upstream's GitHub workflows (`.github/workflows/`): they still call npm directly; whether this repository keeps, changes or adds CI is raised separately.
- A production image (a static build behind a web server): plan 2 or later, once the build no longer depends on Umi.

## Proposed changes

Each step: the RED command first, then the files, then the GREEN command, recorded here with its exact command and result (AGENTS.md 6.1). Steps marked "upstream touch" change a file the original author wrote, and say so (AGENTS.md 3.1).

### Step 0: check what the docs don't state

Facts this plan relies on that no documentation states, checked by running them before Step 1 relies on them:
1. The Node version inside `mcr.microsoft.com/playwright:v1.64.1-noble`, by running `node --version` in it. The project needs Node 22 or newer (`package.json` `engines`). If the image has no suitable Node, the fallback is the route Playwright documents for building your own image (https://playwright.dev/docs/docker#build-your-own-image): an official Node 22 image plus `npx playwright install --with-deps chromium` at the locked Playwright version.
2. That Umi's development server can listen on all interfaces inside a container (so the published port reaches it), and how: Umi's documented `HOST` environment variable, read from its docs before use.
3. That saving a file on the machine reloads the page through the bind mount.

### Step 1: run the app with Docker only (WFND.D1.DV.J1.A1, A2, A3)

- RED: `make upd` fails: no Makefile target.
- Files:
  - `Dockerfile`: the Playwright image from Step 0, pinned; `npm ci` from `package-lock.json` at build time, so dependencies live in the image; the project folder at `/app`.
  - `.dockerignore`: allow-list style, like the backend's.
  - `docker-compose.yml`: service `app`, built from the Dockerfile, running `npm start` (the fake API on), the project folder bind-mounted with `node_modules` kept from the image (an anonymous volume), port `"127.0.0.1:${APP_PORT:-8000}:8000"`, `init: true`, `ipc: host`.
  - `env.example` with `APP_SERVICE_NAME` and `APP_PORT`; `scripts/makefile/docker_env.sh` building `.env` from `env.example` and `.secrets`, as the backend's does.
  - `Makefile`: `SHELL := bash`, `.SHELLFLAGS := -eu -o pipefail -c`, `.SILENT:`, `DOCKER_COMPOSE := docker compose -p $(PROJECT_NAME)`; targets `docker-env`, `upd`, `up`, `down`, `ps`, `logs` (with `service=` and `tail=`).
  - `.gitignore`: `.env`, `.secrets`.
- GREEN: `make upd`, then the app answers at `http://127.0.0.1:8000`, and the existing `e2e/login.spec.ts` flow works by hand.

### Step 2: `make check` (WFND.D2.DV.J2.A1)

- RED: `make check` fails: no target.
- Files: `Makefile` target `check`, mirroring the backend's: every linter, every import-contract check and the unit tests only, in a one-off container (`docker compose run --rm --no-deps app …`): `npx biome lint` (the read-only form; never `npm run biome`, which rewrites files, AGENTS.md 1.1), `npx tsc --noEmit`, `npx antd lint ./src`, then the unit tests with Vitest. No integration or end-to-end test runs here; those run in `make test-docker` (Step 3). The import-contract checks don't exist yet: plan 3 adds them to this target. Until plan 3 separates unit from integration tests, upstream's 8 Vitest tests count as unit tests, since each fakes everything around the code it tests.
- GREEN: `make check` runs the linters and upstream's 8 unit tests in Docker, and passes. If an upstream check already fails before any change of ours, that's recorded here and raised, not silenced (AGENTS.md 4.4).

### Step 3: `make test-docker`, `make test-file path=` and `make test-docker-file path=` (WFND.D2.DV.J2.A2, A3)

- RED: `make test-docker` fails: no target. Then `make test-file path=src/app.test.tsx` fails: no target.
- Files:
  - `docker-compose.test.yml`: `ports: !reset []` and `CI: "true"` for `app`, so Playwright's `reuseExistingServer` (`!process.env.CI`) never reuses a server, and the end-to-end tests always start their own app inside the throwaway stack (AGENTS.md 1.3).
  - `Makefile`:
    - `TEST_PROJECT ?= $(PROJECT_NAME)-test`.
    - `test-docker`: every unit, integration and end-to-end test: `npx vitest run` (unit and integration) then `npx playwright test` (end-to-end) in the test project, then `down -v --remove-orphans` whatever the result, exiting with the tests' code.
    - `test-file`: one unit or integration test file or folder (a Vitest path under `src/`), in a one-off container (`docker compose run --rm --no-deps app npx vitest run <path>`), with no app and no throwaway stack, in seconds. Refuses a path under `e2e/`, naming `make test-docker-file`.
    - `test-docker-file`: one end-to-end test file or folder (a Playwright path under `e2e/`), in the throwaway stack, which starts its own app. Refuses a path outside `e2e/`, naming `make test-file`.
    - Both require `path=` and stop with a message without it.
- GREEN: `make test-docker` runs upstream's 8 unit tests and its one end-to-end test, `e2e/login.spec.ts`, in Docker; `make test-file path=src/app.test.tsx` runs that one unit test file in seconds; `make test-docker-file path=e2e/login.spec.ts` runs that one end-to-end file; `make ps` afterwards shows the developer's own `make upd` app still running and nothing of the test project's.

### Step 4: the story-tag reporter (WFND.D2.DV.J2.A4)

- Test-support code, written directly without a RED/GREEN cycle (AGENTS.md 2.1), like the backend's `conftest.py` counts.
- Files: `e2e/reporters/story-counts.ts`, for the end-to-end tests (FE): when each one ends, it reads `test.tags` and `result.status`; at the end of the run, it prints one line per story, `WFND.D4.DV.J4.A1: 29/29 (FE)`, plus a list of untagged end-to-end tests. Unit (FU) and integration (FI) tests get their own counts when plan 3 tags Vitest tests. `playwright.config.ts`: add it next to the html reporter (upstream touch, one line).
- Checked by running `make test-docker` and reading its last lines.

### Step 5: the safety net (WFND.D4.DV.J4.A1, A2, A3)

- End-to-end tests (FE) only, expected to pass on first run (decision above). Before writing each one, the page's code is read to find something only that page shows.
- Files: `e2e/safety-net/` with one spec per area (`user.spec.ts`, `dashboard.spec.ts`, `form.spec.ts`, `list.spec.ts`, `profile.spec.ts`, `result.spec.ts`, `exception.spec.ts`, `account.spec.ts`, `admin.spec.ts`, `chatbot.spec.ts`, `shell.spec.ts`), every test tagged with its story ID.
  - One test per page route in `config/routes.ts` (29), logging in through the login page with the fake API's `admin` / `ant.design` where the page needs it.
  - `shell.spec.ts`: the redirects (`/`, each section's bare path, `/user`), the Admin menu for `admin` and not for `user` / `ant.design`, `/admin/sub-page` showing 403 for `user`, and a logged-out visit sending me to the login page.
  - A shared fixture routes every request that leaves `127.0.0.1` to a failure, except the chatbot's call to `api.x.ant.design`, which the chatbot test answers with a fake (WFND.D4.DV.J4.A3).
- Run: `make test-docker-file` with each new file's path, such as `path=e2e/safety-net/user.spec.ts` (one end-to-end test file), while writing it; `make test-docker` (every unit, integration and end-to-end test) at the end.

### Step 6: the Dev Container (WFND.D3.DV.J3.A1)

- Files: `.devcontainer/devcontainer.json`: `dockerComposeFile` pointing at `docker-compose.yml`, `service: "app"`, `workspaceFolder: "/app"`, `shutdownAction: "none"` (so closing VS Code leaves `make upd`'s app alone), and the Biome extension under `customizations.vscode.extensions`.
- Checked by human check 5.

### Step 7: hooks without npm (WFND.D3.DV.J3.A2)

- Files:
  - `.pre-commit-config.yaml`: local hooks `make check` (stage pre-commit) and `make test-docker` (stage pre-push); a commit-msg hook running commitlint in the container (upstream's `.husky/commit-msg` does this today); the backend's pre-commit-hooks v6.0.0 basics.
  - Upstream touch: `package.json`'s `prepare` script drops `npx husky &&`, keeping `max setup`, so installing dependencies in the image never takes over git's hooks. `.husky/` stays in place, no longer called (AGENTS.md 3.1: nothing upstream is deleted); `husky` and `lint-staged` stay installed.
- Checked by human check 6.

### Step 8: documentation

- `README.md`: a new section at the top, "Running with Docker" (the make targets) and the Commit Protocol (the backend's, adapted, AGENTS.md 1.4); upstream's text below it unchanged (AGENTS.md 3.4).
- The `WFND` stories file's status columns, from a full `make test-docker`.
- `CHANGELOG.md`, created at the plan's commit.

## File summary

New: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `docker-compose.test.yml`, `env.example`, `scripts/makefile/docker_env.sh`, `Makefile`, `e2e/reporters/story-counts.ts`, `e2e/safety-net/*.spec.ts`, `.devcontainer/devcontainer.json`, `.pre-commit-config.yaml`, `CHANGELOG.md`.
Changed (upstream touch, flagged): `playwright.config.ts` (one reporter line), `package.json` (`prepare`), `README.md` (a section added above upstream's text), `.gitignore` (`.env`, `.secrets`).

## Verification plan

- Each step's RED and GREEN, recorded with its exact command and result in this file.
- At the end: `make check` (every linter and unit test) and `make test-docker` (every unit, integration and end-to-end test) pass; the reporter shows every `WFND.D4` story with its end-to-end counts and no untagged end-to-end test.
- The human checks below, on the developer's own machine.

## Human checks

The human checks start here. Each runs from this repository's root, in a terminal on the developer's own machine.

**Setup.** Docker, make, git and the pre-commit tool are installed. Node isn't needed; if the machine has Node, nothing here uses it, and check 1 shows that the app's Node comes from the image.

**Seeded data.** The fake API's two accounts, from `mock/user.ts`: `admin` / `ant.design` (admin role) and `user` / `ant.design` (user role).

**Who can do what.** `admin` sees the Admin menu and `/admin/sub-page`; `user` doesn't, and gets the 403 page there.

To be written in full when the steps are built (AGENTS.md 1.3: a domain's checks are handed over once its journeys are built), one per journey:

1. The app starts with Docker only, and its Node comes from the image (WFND.D1.DV.J1.A1, A3).
2. A saved change shows in the browser without a rebuild (WFND.D1.DV.J1.A2).
3. `make check` (every linter and unit test), `make test-docker` (every unit, integration and end-to-end test), `make test-file` (one unit test file, in seconds) and `make test-docker-file` (one end-to-end test file) run in Docker, and the developer's own app keeps running through the test run (WFND.D2.DV.J2.A1, A2, A3).
4. The story counts print at the end of `make test-docker` (WFND.D2.DV.J2.A4).
5. VS Code's "Reopen in Container" gives TypeScript help in `src/` (WFND.D3.DV.J3.A1).
6. A commit runs `make check`, a push runs `make test-docker`, and a bad commit message is refused (WFND.D3.DV.J3.A2).
7. The safety net, by eye: the analysis dashboard and the 403 page for `user` look as they did under `npm start` (WFND.D4.DV.J4.A1, A2).

Human checks end here.
