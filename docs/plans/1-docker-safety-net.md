# Plan 1: Docker-first, and a safety net before Umi is replaced

**Status:** done (2026-12-08 to 2026-12-17). Steps 0 to 9 built; human checks 1 to 4 and 6 passed, 5 not run. Merged into `master` as `7b80c06e` (v0.2.0, pull request #2, squashed from `eed1ead0`, `e239af53`, `f8c38e46` and `04ca0d8c`), with all 18 GitHub checks green.

## Goal

A developer can run, check, test, edit and commit this frontend with only Docker, make, git and the pre-commit tool on their machine, never npm; and every page the template ships is pinned by an end-to-end test that knows nothing about Umi, so plan 2 can replace Umi underneath without breaking a page silently.

## User stories

The stories are in `docs/plans/user-stories/1-docker-safety-net-user-stories.md` (feature code `WFND`, actor DV developer). This plan never copies them; it cites them by ID.

## Where this plan sits

This repository is a fork of https://github.com/ant-design/ant-design-pro, becoming the frontend for https://github.com/Kgotso-Koete/fastapi-clean-example. The rebuild is split into plans, each committed on its own after its human checks (decided 2026-12-04):

1. Docker-first and the safety net (this plan)
2. Replace Umi with our own wiring (Vite, React Router, react-intl, our own API client, MSW). It also moves upstream's fonts, logo and pictures from Alibaba's servers into the app itself (`WSEC.D5.T12`, decided 2026-12-17), and gives the no-internet end-to-end test (FE) a request of its own to watch: today it waits for the login page's Alibaba font request ([e2e/safety-net/internet.spec.ts, line 10](../../e2e/safety-net/internet.spec.ts#L10)), which then no longer happens.
3. Modules and DDD layers (registrable modules, per-module tests, boundary rules, `DISPLAY_DEMO_PAGES`)
4. Account screens (`WACC`)
5. Admin users screens (`WADM`)
6. Organization screens (`WORG`)
7. Security in the browser (`WSEC`), last, as the backend's plan 17 builds its browser-facing step
8. South African languages: the language menu offers English, Afrikaans, isiZulu and Sesotho. It runs straight after plan 2, before plan 3 (decided 2026-12-18, `docs/plans/2-replace-umi.md`, Decisions 13 to 15).

Then the production-readiness roadmap (`docs/plans/0-production-readiness-roadmap.md`), the last set of changes before the app ships (decided 2026-12-07).

## Decisions (each taken by the human maintainer, one at a time, AGENTS.md 4.10)

- **Docker-first goes all the way** (2026-12-04). The app, Vitest, Playwright, Biome, the TypeScript check and `npx antd lint ./src` all run in containers through make; VS Code works inside a Dev Container; no npm on the developer's machine, ever. The reason: the backend runs with `make upd`, and a developer shouldn't have to wrestle a JavaScript toolchain before trying the template.
- **Keep every upstream page and component, and pin each one** (2026-12-04). This repository is also a component library (AGENTS.md 3.1). A later `DISPLAY_DEMO_PAGES` setting (plan 3) hides demo pages; nothing is deleted.
- **Git hooks by the Python pre-commit tool** (2026-12-04), as in the backend (https://github.com/pre-commit/pre-commit): `make check` before each commit, `make test-docker` before each push, both in Docker. husky can't stay: its `prepare` step needs npm on the machine.
- **How plan 1 fits TDD** (2026-12-04). Docker work: the RED is the real make command failing before it exists (no such target, no image); the GREEN is the same command doing its job in Docker. Safety-net end-to-end tests (FE) pin behaviour that already exists, so they are expected to pass the first time they run; nothing is broken to watch them fail (AGENTS.md 2.1). Developer human checks confirm the rest.
- **Story IDs on tests: each runner's own tags** (2026-12-04). Playwright's `tag` option now; Vitest's equivalent is checked against its docs in plan 3. A small reporter prints passed/run per story at the end of a run.
- **The container runs as the developer's own user id, read by the Makefile** (2026-12-08, option C of four). The app writes files into the shared project folder (Umi's `src/.umi/`, `.turbopack/`, test reports), and whoever the container runs as owns them on the machine. `scripts/makefile/docker_env.sh` writes `HOST_UID=$(id -u)` and `HOST_GID=$(id -g)` into `.env`; `docker-compose.yml` passes them to the Dockerfile, which creates a user `developer` with those ids. The options weighed:
  - A, root (the Playwright image's default): root-owned files in the project, cleaned only with `sudo`. 3/10.
  - B, a fixed id 1000 (the image's `ubuntu` user): breaks on a machine or CI runner whose id isn't 1000 (GitHub's runners use 1001). 6/10.
  - C, the developer's own id: files are always theirs, on any Linux machine and in CI. 9/10. Chosen.
  - D, the backend's way: a fixed user that isn't root (`runner`, id 999) that never writes into the shared folder (the backend sets `PYTHONDONTWRITEBYTECODE=1` and `COVERAGE_FILE=/tmp/.coverage`). It doesn't carry over: Umi must write `src/.umi/` into the source folder, so every folder the app writes would need its own volume. 5/10.
- **Dependencies live in the image, outside the shared project folder, as the backend's do** (2026-12-08, option C of three, after a measured experiment). The project folder is shared at `/workspace/app`; `npm ci` installs into `/workspace/node_modules`, one folder up, where Node finds them by walking up from the importing file, as the backend's `uv sync` installs into the image's `/usr/local` (its `UV_PROJECT_ENVIRONMENT`). An empty volume over `/workspace/app/node_modules` hides any `node_modules` on the developer's machine (installed by another Node), and the dependencies' commands are on the image's `PATH`, called directly, never through `npx` (which looks only in the project's own, empty, `node_modules`). The options weighed:
  - A, the dependencies in a volume over `/workspace/app/node_modules`, copied fresh from the image on every start: always right, but copying 1.9 GB in 131,048 files took **179 s on every `make upd`** with the image already built, against 1 s when the volume was kept; every `make check` and test run would pay it too. 3/10.
  - B, keep one dependency volume per stack, refilled by a small script only when the image changes: fast, but a script to keep and a test stack that isn't fully throwaway. 7/10.
  - C, dependencies in the image outside the shared folder: one install, nothing copied at start-up, no script, the backend's structure. 9/10. Chosen once the experiment passed (all in Docker, logs in `logs/plan1-spikeC-*.log`, not committed): a second `make upd` took **2 s**; utoopack bundled in about 15 s with the dependencies outside the project folder; the login page rendered in Chromium in the container with no page errors, and the fake API's `admin` / `ant.design` login answered 200; `vitest run` passed 9 files, 54 tests, in 19 s; `playwright test e2e/login.spec.ts` passed (see Step 1 for its one cold-start retry); `biome lint`, `tsc --noEmit` and `antd lint ./src` all ran and exited 0; no file in the project ended up owned by anyone but the developer.

  Why the backend's split doesn't apply here: the backend installs twice from `uv.lock`, in the image (to run the app and `make test-docker`) and in `.venv` on the machine (for `make check`, its hooks and its wiki, run with `uv run`). This plan has no npm on the machine (the first decision above), so the frontend has only the image's install.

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
- Removing, rewriting or "fixing" any upstream page, component or test (AGENTS.md 3.1, 3.4). Upstream's Vitest tests (9 files, 54 tests, counted on 2026-12-08), counted as unit tests (FU) until plan 3 separates unit from integration tests, and its one Playwright end-to-end test (FE), `e2e/login.spec.ts`, run as they are.
- Upstream's GitHub workflows (`.github/workflows/`): they still call npm directly; whether this repository keeps, changes or adds CI is raised separately.
- A production image (a static build behind a web server): plan 2 or later, once the build no longer depends on Umi.

## Proposed changes

Each step: the RED command first, then the files, then the GREEN command, recorded here with its exact command and result (AGENTS.md 6.1). Steps marked "upstream touch" change a file the original author wrote, and say so (AGENTS.md 3.1).

### Step 0: check what the docs don't state

Facts this plan relies on that no documentation states, checked by running them before Step 1 relies on them:
1. The Node version inside `mcr.microsoft.com/playwright:v1.64.1-noble`, by running `node --version` in it. The project needs Node 22 or newer (`package.json` `engines`). If the image has no suitable Node, the fallback is the route Playwright documents for building your own image (https://playwright.dev/docs/docker#build-your-own-image): an official Node 22 image plus `npx playwright install --with-deps chromium` at the locked Playwright version.
2. That Umi's development server can listen on all interfaces inside a container (so the published port reaches it), and how: Umi's documented `HOST` environment variable, read from its docs before use.
3. That saving a file on the machine reloads the page through the bind mount.

**Results (2026-12-08):**
1. `docker run --rm mcr.microsoft.com/playwright:v1.64.1-noble bash -c 'node --version; npm --version; id'` printed `v26.13.0`, `11.20.0` and `uid=0(root)`: Node 26 meets "22 or newer", so no image of our own is needed. The image also ships the users `ubuntu` (id 1000) and `pwuser` (id 1001).
2. Umi's dev server already listens on every interface: `node_modules/@umijs/preset-umi/dist/constants.js` sets `DEFAULT_HOST = "0.0.0.0"` and `DEFAULT_PORT = "8000"`, and `dist/commands/dev/dev.js` reads `process.env.HOST` only to override it. Nothing to set.
3. With the app running (`make upd`), a watcher inside the container saw a change made on the machine: `docker exec react-clean-example-app-1 node -e '...fs.watch("/app/src", ...)...'` printed `container saw: change global.tsx` right after `touch src/global.tsx` on the machine (run while the project was still at `/app`, before the dependencies decision). Utoopack logged nothing for a timestamp-only change; whether the page reloads after a real edit is human check 2.

### Step 1: run the app with Docker only (WFND.D1.DV.J1.A1, A2, A3)

- RED: `make upd` fails: no Makefile target.
- Files:
  - `Dockerfile`: the Playwright image from Step 0, pinned; a user `developer` with the developer's own ids (the decisions of 2026-12-08); `npm ci --ignore-scripts && npm rebuild` from `package-lock.json` at build time into `/workspace/node_modules`, outside the shared folder (`--ignore-scripts` skips the project's own `prepare`, which needs git and the source; `npm rebuild` then runs the dependencies' own install scripts); `/workspace/node_modules/.bin` on `PATH`; the project folder at `/workspace/app`.
  - `.dockerignore`: allow-list style, like the backend's: only `package.json`, `package-lock.json` and `.npmrc`, since the source reaches the container through the shared folder.
  - `docker-compose.yml`: service `app`, built from the Dockerfile with `HOST_UID` and `HOST_GID`, running `npm start` (the fake API on), the project folder shared at `/workspace/app` with an empty volume over its `node_modules`, port `"127.0.0.1:${APP_PORT:-8000}:8000"`, `init: true`, `ipc: host`.
  - `env.example` with `APP_SERVICE_NAME` and `APP_PORT`; `scripts/makefile/docker_env.sh` building `.env` from `env.example` and `.secrets`, as the backend's does, then adding `HOST_UID` and `HOST_GID`.
  - `Makefile`: `SHELL := bash`, `.SHELLFLAGS := -eu -o pipefail -c`, `.SILENT:`, `DOCKER_COMPOSE := docker compose -p $(PROJECT_NAME)`; targets `docker-env`, `upd`, `up` (both with `--build --force-recreate --renew-anon-volumes`), `down` (with `-v --remove-orphans`), `ps`, `logs` (with `service=` and `tail=`).
  - `.gitignore`: `.env`, `.secrets`.
- GREEN: `make upd`, then the app answers at `http://127.0.0.1:8000`, and the existing `e2e/login.spec.ts` flow works by hand.

**Results (2026-12-08):**
- RED: `make upd` printed `make: *** No rule to make target 'upd'.  Stop.` and exited 2.
- GREEN, with the dependencies decision applied:
  - `make upd` exited 0; building the image the first time took 398 s, and a second `make upd` took 2 s.
  - The app answers on `127.0.0.1:8000` only (`ss -ltn` shows `127.0.0.1:8000`); `make ps` lists `react-clean-example-app-1` with `127.0.0.1:8000->8000/tcp`; `make logs service=app tail=3` follows its log.
  - Utoopack bundled in about 15 s. The fake API answers: `curl -s -w ' %{http_code}\n' http://127.0.0.1:8000/api/currentUser` gives `401` logged out, and `curl -s -w ' %{http_code}\n' -X POST -H 'Content-Type: application/json' -d '{"username":"admin","password":"ant.design","type":"account"}' http://127.0.0.1:8000/api/login/account` gives `{"status":"ok","type":"account","currentAuthority":"admin"} 200`.
  - In Chromium inside the container (`docker exec`, Playwright's `chromium.launch()`), `/user/login` showed "Account Login", "Remember me" and "Login", with no page errors.
  - `docker compose -p react-clean-example run --rm --no-deps -e CI=true app playwright test e2e/login.spec.ts --reporter=list`, with the `make upd` app stopped, exited 0: `1 flaky, 1 passed (39.8s)`. "should login success" failed its first attempt (`getByText(/Welcome/)` not visible within upstream's 10 s, because the dev server compiles each page on its first visit) and passed on retry; upstream's test stays as it is (AGENTS.md 3.4), and Step 5's tests allow for a cold compile.
  - `find . -path ./node_modules -prune -o ! -user 1000 -print` listed nothing: every file the app wrote (`src/.umi/`, `.turbopack/`, `e2e-out/`) is the developer's.
  - The "works by hand" part is human check 1.
- Found on the way, for later steps:
  - **Two apps can't share the project folder.** With the `make upd` app running, the same end-to-end test failed six times with `net::ERR_CONNECTION_REFUSED`: its own app logged `Unable to acquire utoo pack dev persistent cache lock at /workspace/app/.turbopack/lock` and never started. Step 3's test stack must keep its own copy of the caches; raised as a decision there.
  - **The app and its tools reach the internet:** the login page loads fonts and an image from `mdn.alipayobjects.com`, and `antd lint` checks online for a newer `@ant-design/cli`. Step 5's rule that no end-to-end test reaches the internet (WFND.D4.DV.J4.A3) has to handle both.
  - **npm's install scripts:** `npm rebuild` warned `6 packages have install scripts not yet covered by allowScripts`; npm 11 only warns, a later npm may block them. The image pins npm 11.20.0 through the Playwright image.
  - **`npm audit`** reports 58 vulnerabilities (11 low, 33 moderate, 13 high, 1 critical) in the locked dependencies: for WSEC.D7.DV.J1.A1 (plan 7), not this plan.

### Step 2: `make check` (WFND.D2.DV.J2.A1)

- RED: `make check` fails: no target.
- Files: `Makefile` target `check`, mirroring the backend's: every linter, every import-contract check and the unit tests only, in a one-off container (`docker compose run --rm --no-deps app …`): `biome lint` (the read-only form; never `npm run biome`, which rewrites files, AGENTS.md 1.1), `tsc --noEmit`, `antd lint ./src`, then the unit tests with Vitest, each called by name from the image's `PATH`, never through `npx` (the dependencies decision of 2026-12-08). No integration or end-to-end test runs here; those run in `make test-docker` (Step 3). The import-contract checks don't exist yet: plan 3 adds them to this target. Until plan 3 separates unit from integration tests, upstream's Vitest tests (9 files, 54 tests) count as unit tests, since each fakes everything around the code it tests.
- GREEN: `make check` runs the linters and upstream's unit tests in Docker, and passes. If an upstream check already fails before any change of ours, that's recorded here and raised, not silenced (AGENTS.md 4.4).

**Results (2026-12-08):**
- RED: `make check` printed `make: *** No rule to make target 'check'.  Stop.` and exited 2.
- GREEN: `make check` exited 0 in 37 s, with the `make upd` app running alongside, in one one-off container (`docker compose run --rm --no-deps -T --build app bash -euc '...'`; `-T` so a git hook can run it, `--build` so a dependency change is picked up):
  - `biome lint`: `Checked 315 files ... Found 2 warnings.`, both upstream's (`lint/complexity/useMathMinMax` in `src/components/AvatarList/index.tsx:69` and `src/pages/user/register/index.tsx:54`)
  - `tsc --noEmit`: no errors
  - `antd lint ./src`: `Scanned 238 files. Found 47 issues`, all warnings in upstream code (static `message`/`notification` calls, the deprecated `List`), none failing the command
  - `vitest run`: `Test Files 9 passed (9)`, `Tests 54 passed (54)`
- Upstream's warnings are recorded, not fixed (AGENTS.md 3.4). That a failing tool fails the whole command rests on `bash -e`; it isn't shown by breaking code (AGENTS.md 2.1), and is part of human check 3.

### Step 3: `make test-docker`, `make test-file path=` and `make test-docker-file path=` (WFND.D2.DV.J2.A2, A3)

- RED: `make test-docker` fails: no target. Then `make test-file path=src/app.test.tsx` fails: no target.
- Files:
  - `docker-compose.test.yml`: `ports: !reset []` and `CI: "true"` for `app`, so Playwright's `reuseExistingServer` (`!process.env.CI`) never reuses a server, and the end-to-end tests always start their own app inside the throwaway stack (AGENTS.md 1.3); and volumes of its own over `.turbopack/` and `src/.umi/` (decision of 2026-12-08, below), both thrown away with the stack (decision of 2026-12-10, Step 5, which replaced the warm cache of 2026-12-09).
  - `Makefile`:
    - `TEST_PROJECT ?= $(PROJECT_NAME)-test`.
    - `test-docker`: every unit, integration and end-to-end test: `vitest run` (unit and integration) then `playwright test` (end-to-end) in the test project, then `down -v --remove-orphans` whatever the result, exiting with the tests' code.
    - `test-file`: one unit or integration test file or folder (a Vitest path under `src/`), in a one-off container (`docker compose run --rm --no-deps app vitest run <path>`), with no app and no throwaway stack, in seconds. Refuses a path under `e2e/`, naming `make test-docker-file`.
    - `test-docker-file`: one end-to-end test file or folder (a Playwright path under `e2e/`), in the throwaway stack, which starts its own app. Refuses a path outside `e2e/`, naming `make test-file`.
    - Both require `path=` and stop with a message without it.
- GREEN: `make test-docker` runs upstream's unit tests (9 files, 54 tests) and its one end-to-end test, `e2e/login.spec.ts`, in Docker; `make test-file path=src/app.test.tsx` runs that one unit test file in seconds; `make test-docker-file path=e2e/login.spec.ts` runs that one end-to-end file; `make ps` afterwards shows the developer's own `make upd` app still running and nothing of the test project's.

**Decision: the test stack keeps its own copy of what the dev server writes** (2026-12-08, option A of three). The backend's test stack shares the project folder with the dev stack (its `docker-compose.test.yml` inherits `.:/code`) and is safe because the backend's app never writes there. Umi's dev server does: `src/.umi/` on every start, and utoopack's cache `.turbopack/`, which it locks; with the developer's app running, a second dev server couldn't take the lock and never started (Step 1's findings). So the test stack puts an empty volume of its own over both folders, thrown away with the stack; the Dockerfile creates the two folders owned by the developer so the volumes are writable, and `docker_env.sh` creates the mount points in the project folder as the developer, so Docker never creates them there owned by root. The options weighed: A, the test stack's own copies: isolated and throwaway, at the cost of a cold compile on every run, 8/10, chosen; B, turn off utoopack's persistent cache in the test stack: unresearched, an upstream `config/config.ts` touch, and both apps would still write `src/.umi/`, 4/10; C, `make test-docker` stops the developer's app and restarts it afterwards: breaks WFND.D2.DV.J2.A2, 2/10.

**Decision: the test stack keeps a warm utoopack cache between runs** (2026-12-09, option A of three; **superseded on 2026-12-10**, Step 5: the loop's cause was found and fixed, and the warm cache was removed). A cold `.turbopack/` cache sometimes sends `/dashboard/analysis` into an endless reload loop after login (the open problem in the results below), so a throwaway cache would make `make test-docker`, and the pre-push hook, fail by chance. The stack's `.turbopack/` moves into a named volume of its own, kept between test runs and never mounted by the developer's app, so the lock clash can't come back; `src/.umi/` stays throwaway. To start cold again: `docker volume rm react-clean-example-test-turbopack-cache`. Both the loop and this volume end with plan 2, which replaces Umi and utoopack. The options weighed: A, a warm cache for the test stack only: about 10 lines, the first run after a clone can still loop, the stack keeps compiled code (never data) between runs, 6/10, chosen; B, run the test stack's dev server under webpack instead of utoopack: an env-gated touch to upstream's `config/config.ts`, and the safety net would pin pages under a different bundler from the one developers run, 5/10; C, accept the flakiness and lean on retries: hooks failing by chance, 2/10.

**Results (2026-12-08 and 2026-12-09):**
- RED: `make test-docker`, `make test-file path=src/app.test.tsx` and `make test-docker-file path=e2e/login.spec.ts` each printed `make: *** No rule to make target '...'.  Stop.` and exited 2.
- `make test-file path=src/app.test.tsx` exited 0 in 13 s (image rebuild included): `Test Files 1 passed (1)`, `Tests 6 passed (6)`.
- `make test-file path=e2e/login.spec.ts`, `make test-docker-file path=src/app.test.tsx`, `make test-file` and `make test-docker-file` each refused with a message naming the right command, and exited 2.
- With the volumes in place, the test stack's app starts beside the developer's `make upd` app (the lock clash is gone), and "should show login form" passes.
- **Found: with a throwaway cache, "should login success" is flaky in the test stack, sometimes failing all three attempts** (answered by the warm-cache decision above; results after this list). After login, `/dashboard/analysis` sometimes never loads: in probes (a browser logging in, then reading the page every 5 s), the page reloaded 96 times in 60 s with no browser error, for as long as 6 minutes, while the server recompiled in milliseconds and rewrote the same chunks in `dist/` (179 times for one file in 40 s). What it is and isn't:
  - It happens only with a cold `.turbopack/` cache: the developer's warm `make upd` app showed the dashboard about 10 s after login every time.
  - It isn't the volumes, `CI=true`, or an existing `dist/` (each ruled out by a probe run without it).
  - It isn't the project folder or Docker state: `make test-docker-file path=e2e/login.spec.ts` passed in a clean copy of the project, failed and passed in the real folder, and, run twice under each of two test-project names (`TEST_PROJECT=react-clean-example-test` and `TEST_PROJECT=rce-probe-test`), passed twice under one and failed twice under the other, with identical images (same 13 layers).
  - A fresh clone's first `make upd` showed the dashboard 47 s after login in the one run tried, so a new developer can hit the loop too, but not always.
  - It looks like utoopack's dev server (`utoo pack v1.5.31`, upstream's bundler) on a cold cache. Umi's `HMR=none` doesn't reach it: only Umi's `hmrGuardian` reads `process.env.HMR` (`node_modules/@umijs/preset-umi/dist/features/hmrGuardian/hmrGuardian.js:33`); utoopack runs its own hot-reload channel (`/turbopack-hmr`, in `node_modules/@umijs/bundler-utoopack/dist/index.js`). Root cause not found; raised as a decision.
  - Logs of every run: `logs/plan1-step3-*.log`, `logs/plan1-fresh-*.log`, `logs/plan1-full-upd.log`, and the probes `logs/plan1-probe-*.cjs` (not committed).
- **With the warm cache (2026-12-09), GREEN.** Logs in `logs/plan1-cacheA-*.log` (not committed).
  - RED: before the change, `docker volume ls` listed no test-stack cache volume: every run started cold.
  - `make test-docker-file path=e2e/login.spec.ts`, run 9 times in a row starting from no cache:
    - run 1 (cold, filling the cache): exited 2, `1 failed, 1 passed (1.1m)`, "should login success" failing all three attempts, as before. The volume then held 120 MB, owned by the developer (id 1000).
    - runs 2 to 9 (warm): all exited 0, in 20 s to 46 s. Five were `2 passed`; three (runs 2, 5 and 6) were `1 flaky, 1 passed`.
  - `make test-docker`, run twice: both exited 0, with `Test Files 9 passed (9)`, `Tests 54 passed (54)`, then `1 flaky, 1 passed (38.7s)` (57 s in all) and `2 passed (22.7s)` (40 s).
  - What "flaky" was on a warm cache: the first attempt's page snapshot (`logs/plan1-cacheA-full1-e2e-out/`) shows `status: Utoopack is compiling...`, so the dashboard was still compiling when upstream's 10 s wait ran out, as in Step 1's cold-compile retry. The retry runs against the same server, with the page now compiled, and passes. That's a slow first compile, not the reload loop: in 10 warm runs nothing looped and nothing failed. Upstream's test stays as it is (AGENTS.md 3.4); Step 5's tests allow for a first compile.
  - The leftover `lock` file in the cache didn't stop the next run's dev server.
  - Afterwards, `make ps` showed the developer's `make upd` app still up (started 3 hours earlier), and Docker listed no container or network of the test project; its only volume left was `react-clean-example-test-turbopack-cache`.

### Step 4: the story-tag reporter (WFND.D2.DV.J2.A4)

- Test-support code, written directly without a RED/GREEN cycle (AGENTS.md 2.1), like the backend's `conftest.py` counts.
- Files: `e2e/reporters/story-counts.ts`, for the end-to-end tests (FE): when each one ends, it reads `test.tags` and `result.status`; at the end of the run, it prints one line per story, `WFND.D4.DV.J4.A1: 29/29 (FE)`, plus a list of untagged end-to-end tests. Unit (FU) and integration (FI) tests get their own counts when plan 3 tags Vitest tests. `playwright.config.ts`: add it next to the html reporter (upstream touch, one line).
- Checked by running `make test-docker` and reading its last lines.

**Results (2026-12-09):**
- Playwright drops its own progress and summary output when every reporter claims the terminal, and a reporter that doesn't say counts as claiming it (Playwright 1.64.1, `createReporters` in `node_modules/playwright/lib/runner/index.js`). So `story-counts.ts` answers `printsToStdio()` with `false`, and Playwright's own output stays.
- `make test-docker` exited 0 in 42 s: `Test Files 9 passed (9)`, `Tests 54 passed (54)`, then Playwright's dots and `2 passed (26.4s)`, then:
  - `Story counts, end-to-end tests (FE):`
  - `(no test is tagged with a story)`
  - `Untagged end-to-end tests (FE): 2`, listing `login.spec.ts › Login Page › should show login form` and `login.spec.ts › Login Page › should login success` (upstream's tests, which carry no story).
- `biome format e2e/reporters/story-counts.ts playwright.config.ts` (read-only): `Checked 2 files ... No fixes applied.`
- **Open: `make check` fails after any end-to-end run.** `biome lint` exited 1 with 19,756 errors. None was in `src/` (`biome lint src`: the 2 known warnings); they were in Playwright's HTML report, whose `index.html` bundles minified JavaScript: `biome lint e2e-out` found 3,698 errors after one `make test-docker`, and copies of the report plus probe scripts in `logs/` gave the rest. upstream's `biome.json` doesn't exclude `e2e-out/` or `logs/`. Raised as a decision. Upstream has the same problem (`npm run e2e`, then `npm run lint`); here it would block every commit made after a test run, once Step 7's pre-commit hook runs `make check`.
- **Decision: Biome skips the two test-output folders** (2026-12-09, option A of four). `"!**/e2e-out"` and `"!**/logs"` are appended to the exclusions in upstream's `biome.json` (`files.includes`), an append to an existing list (AGENTS.md 3.1, flagged); `e2e-out/` is upstream's own report folder, already in its `.gitignore`, and `logs/` holds command output (AGENTS.md 1.1). The options weighed: A, append the two folders: 2 lines, and upstream's own `npm run lint` is fixed too, at the cost of one more list to remember when a new output folder appears, 8/10, chosen; B, Biome's `vcs.useIgnoreFile`, so Biome skips whatever git ignores: one rule instead of a second list, but it changes more broadly which files Biome sees, and wasn't researched yet, 8/10; C, `make check` lints named folders only: no upstream touch, but it drifts from `npm run lint` and a new top-level folder would go unchecked without anyone noticing, 4/10; D, `make test-docker` deletes `e2e-out/` after each run: the report and traces are lost when a test fails, 2/10.
- GREEN after the change, with `e2e-out/` and `logs/` both still full: `make check` exited 0 in 26 s: `biome lint` `Checked 315 files ... Found 2 warnings.` (the 2 known ones, in `src/`), then `tsc --noEmit`, `antd lint ./src`, and `Test Files 9 passed (9)`, `Tests 54 passed (54)`.

### Step 5: the safety net (WFND.D4.DV.J4.A1, A2, A3)

- End-to-end tests (FE) only, expected to pass on first run (decision above). Before writing each one, the page's code is read to find something only that page shows.
- Files: `e2e/safety-net/` with one spec per area (`user.spec.ts`, `dashboard.spec.ts`, `form.spec.ts`, `list.spec.ts`, `profile.spec.ts`, `result.spec.ts`, `exception.spec.ts`, `account.spec.ts`, `admin.spec.ts`, `chatbot.spec.ts`, `shell.spec.ts`, and, added while building, `welcome.spec.ts` for the Welcome page and `internet.spec.ts` for the blocking itself), every test tagged with its story ID on the test itself (Biome's `usePlaywrightValidDescribeCallback` rejects the tag on `test.describe`), and `fixtures.ts`: the shared fixture (outside requests blocked; a test fails on an uncaught error in the page, which no page threw when the safety net was written; 2 minutes per test for first-visit compiles) and the `logIn` and `expectNoErrorPage` helpers.
  - One test per page route in `config/routes.ts` (29), logging in through the login page with the fake API's `admin` / `ant.design` where the page needs it.
  - `shell.spec.ts`: the redirects (`/`, each section's bare path, `/user`), the Admin menu for `admin` and not for `user` / `ant.design`, `/admin/sub-page` showing 403 for `user`, and a logged-out visit sending me to the login page.
  - A shared fixture routes every request that leaves `127.0.0.1` to a failure, except the chatbot's call to `api.x.ant.design`, which the chatbot test answers with a fake (WFND.D4.DV.J4.A3).

**Research (2026-12-09):** a probe (`logs/plan1-probe-routes.cjs`, output in `logs/plan1-probe-routes.log`, not committed) logged in as `admin` in the `make upd` app and opened all 29 page routes, listing every host outside `localhost` each page contacted. Every page contacts some just by loading: `mdn.alipayobjects.com` (fonts and images, on every page, the login page included), `gw.alipayobjects.com` (the logo and avatars, on every page inside the layout), and, on the Welcome page only, `img.shields.io` and `react.review` (badge images). The chatbot contacted nothing outside on load.

**Decision: outside requests are blocked, and a test fails only if its page then doesn't work** (2026-12-09, option A of four). WFND.D4.DV.J4.A3's criterion "any other request leaving `127.0.0.1` … fails that test" would have failed all 29 tests, since upstream's pages fetch fonts, logos and avatars from Alibaba's servers, and changing the pages is ruled out (AGENTS.md 3.1); the criterion now reads "is blocked, so a page that needs one fails its test", which keeps the story's goal (passing offline, never depending on someone else's service). The options weighed: A, block every outside request, the page's own content decides: about 15 lines in one fixture, nothing to maintain as upstream's asset hosts change, 8/10, chosen; B, block them and also fail the test for any host not on a list of today's four: flags new outside dependencies early, but most would be harmless images or fonts, and it adds a list to maintain through plan 2, 6/10; C, the criterion as written, failing on any outside request: all 29 tests red, 1/10; D, let the safety net reach the internet: tests break offline or when Alibaba's servers are slow, 2/10.

**Decision: the end-to-end tests run one at a time** (2026-12-09, option A of four). Upstream's fake API remembers one login for the whole server, not one per browser: `mock/user.ts` keeps it in a single variable, `access`, set by `POST /api/login/account` and emptied by `POST /api/login/outLogin`. Playwright runs tests side by side (2 at a time on a 4-CPU machine), so the three WFND.D4.DV.J4.A2 tests that log in as `user` or log out would change who a concurrent `admin` test is logged in as, and it would fail by chance. `make test-docker` and `make test-docker-file` pass `--workers=1` to `playwright test`, with no upstream file touched; each test logs in as whoever it needs at its own start. It can go back to parallel once logins are per browser (plan 2 or 3). The options weighed: A, one worker: simple and predictable, about twice the end-to-end time, 8/10, chosen; B, two Playwright projects, the `admin` tests in parallel and then the three login-changing tests (project `dependencies`): about the parallel time, but a heavier touch to upstream's `playwright.config.ts`, and every future test has to be put in the right project, 6/10; C, cover the three by human checks only: the access rule and the logged-out redirect would have no automated test, 3/10; D, run in parallel and rely on retries: failures by chance in the pre-push hook, 2/10.

- Run: `make test-docker-file` with each new file's path, such as `path=e2e/safety-net/user.spec.ts` (one end-to-end test file), while writing it; `make test-docker` (every unit, integration and end-to-end test) at the end.

**Research for the markers (2026-12-09):** a second probe (`logs/plan1-probe-content.cjs`, output in `logs/plan1-probe-content.log`, not committed), with every outside request blocked as the fixture blocks them, opened all 29 page routes in the `make upd` app and printed each page's headings and main content. Every page still showed its content, with no uncaught error, so blocking costs nothing; a fifth outside host, `cdn.jsdelivr.net`, was blocked too. It also showed what the shell tests pin: the redirects; `user` sees no Admin menu item and gets the layout's own 403 (`抱歉，你无权访问该页面`) at `/admin/sub-page`; logged out, `/welcome` goes to `/user/login?redirect=%2Fwelcome`; the avatar menu's "log out" is `退出登录`, under the header label `ProUser` (`avatarProps.title` in `src/app.tsx`).

**Results (2026-12-09 and 2026-12-10):**
- `make test-docker-file path=e2e/safety-net/dashboard.spec.ts` exited 0: `3 passed (53.8s)`, and the reporter's first tagged line, `WFND.D4.DV.J4.A1: 3/3 (FE)`.
- `make test-docker-file path=e2e/safety-net`, first run: exited 2 after 681 s, `2 failed, 34 passed (11.3m)`. Both failures were the tests' own: the advanced form's marker `仓库管理` also matched the label `仓库管理员` (fixed with `exact: true`), and the logout test hovered on the user's name, which the header doesn't show (fixed: the header's label is `ProUser`). Biome's lint then rejected the story tag on `test.describe` (`usePlaywrightValidDescribeCallback`), so each test carries it; formatting follows `biome format`.
- Second run: exited 2 after 546 s, `1 failed, 35 passed (9.0m)`: an unknown address under `/user` showed the login page. Logged out, `src/app.tsx` lets only `/user/login`, `/user/register` and `/user/register-result` through and sends any other address to the login page; the test ran just after the shell's logout test, and its address check passed before the redirect. Fixed in the test: it logs in first, and checks the address after the page has shown.
- `make test-docker-file path=e2e/safety-net/user.spec.ts`, the first run after the machine had restarted: exited 2, `1 failed, 3 passed (4.3m)`: the register page reloaded over and over (`10 × navigated to "http://localhost:8000/user/register"`, `status: Utoopack is compiling...`), the reload loop of Step 3, on the warm test-stack cache. The same command twice more exited 0 in 34 s and 27 s, `4 passed` each time. So a warm cache makes the loop rare, not impossible; if it comes back, it's raised again.
- `make test-docker-file path=e2e/safety-net`, third run: exited 0 in 311 s: `36 passed (5.1m)`, then `WFND.D4.DV.J4.A1: 29/29 (FE)`, `WFND.D4.DV.J4.A2: 6/6 (FE)`, `WFND.D4.DV.J4.A3: 2/2 (FE)`, `Untagged end-to-end tests (FE): 0`.
- `make check` exited 0 in 36 s: `biome lint` `Checked 330 files ... Found 2 warnings.` (the 2 known ones), `tsc --noEmit` clean, `antd lint ./src` the 47 known warnings, `Test Files 9 passed (9)`, `Tests 54 passed (54)`.
- `make test-docker` exited 2 in 417 s: `Test Files 9 passed (9)`, `Tests 54 passed (54)`, then `Running 38 tests using 1 worker`, `1 failed, 37 passed (6.6m)`, the story counts as above, and `Untagged end-to-end tests (FE): 2` (upstream's two login tests). The failure was upstream's "should login success", the first test after the test app started, on all three attempts: the first showed an empty page, the second `正在加载资源` ("loading resources"), the third `3 × navigated to "http://localhost:8000/dashboard/analysis"` within its 10 s. That's the reload loop again, the second time on the warm cache. **Open: raised as a decision**, since the pre-push hook runs this command. Nothing of the test project was left running.

**The reload loop's cause, found (2026-12-10, a 30-minute look the human maintainer chose, option A of three; B, warming the pages up before the tests, 5/10; C, living with it until plan 2, 2/10).**
- Upstream's `config/config.ts` turns on `utoopack.devServer.lazyDynamicImports` (and `dynamicHmrChunkLists`). With lazy dynamic imports, the dev server compiles a page's code only when the browser first asks for it. On a cold cache, every reload set off another tiny compile (about 200 tasks, 0 to 8 ms, in the server's log) and another reload, without end. A warm cache already holds the code, so it loops only rarely.
- How it was measured: a probe (`logs/plan1-probe-loop.cjs`, not committed) ran inside a fresh test-stack container with a brand-new, empty cache volume each time. It started the dev server (`npm start`), logged in as `admin` with outside requests blocked, and for 90 s counted how many times the browser landed on `/dashboard/analysis` and when the dashboard's content showed. The variable was set in a throwaway `config/config.local.ts`, which Umi merges over `config/config.ts` in development only (`lodash.merge`, `node_modules/@umijs/core/dist/config/config.js`); it was deleted afterwards. The servers' logs are `logs/rce-loop-*-server.log` (not committed).
  - Upstream's settings (the control), 3 runs: 90, 86 and 73 landings; the dashboard never showed; 176 to 209 lines in the server's log.
  - `lazyDynamicImports: false`, 3 runs: 1 landing each time; the dashboard showed 7, 9 and 7 s after login; 16 lines in the server's log.
  - A first guess, the watcher also ignoring the bundler's output and cache (`watch.ignored: ['node_modules', 'dist', '.turbopack']`; utoopack ignores only `node_modules` by default, per `NapiWatchOptions` in `node_modules/@utoo/pack/cjs/binding.d.ts`), changed nothing: 86, 84 and 88 landings, the dashboard never showed.
  - On a cold cache, upstream's `e2e/login.spec.ts` (10 s wait) failed 4 of 4 runs even so, which is why the probe, not that test, was the measure.
- What the setting is for isn't stated anywhere this investigation found (`@utoo/pack` 1.5.31 ships no documentation for it); the name says it defers compiling dynamically imported code until it's asked for. How to apply the finding is raised as a decision.

**Decision: lazy dynamic imports off, for every run of the dev server** (2026-12-10, option A of four). Upstream touch, flagged (AGENTS.md 3.1): `config/config.ts`'s `utoopack.devServer.lazyDynamicImports` goes from `true` to `false`, with a comment citing this plan. Both the developer's `make upd` app and the test stack stop looping, and both run the same configuration; it ends with plan 2, which replaces the bundler. The options weighed: A, change upstream's value: one value, one less difference between the app you see and the app the tests see, 8/10, chosen; B, only in the tests (`lazyDynamicImports: !process.env.CI`): logic in an upstream file, and the developer's app could still loop on a cold cache, 6/10; C, a committed `config/config.local.ts` with the override: Umi's `.local` file is meant for a developer's own uncommitted settings, 3/10; D, keep upstream's setting and rely on the warm cache: pushes blocked at random, 2/10.

**Results after the change (2026-12-10):**
- `make check` exited 0: `Checked 331 files ... Found 2 warnings.` (the 2 known ones), `Tests 54 passed (54)`.
- `make test-docker-file TEST_PROJECT=rce-lazyoff-N path=e2e/login.spec.ts`, three runs, each with a brand-new cold cache (the run that failed 4 of 4 before the change): all exited 0, `2 flaky`, `2 flaky`, `1 flaky, 1 passed (1.2m)`. "Flaky" is a pass on a retry: on a cold cache the first visit to a page still compiles it, longer than upstream's 10 s and 30 s waits; the retry finds it compiled.
- `make test-docker` (warm cache) exited 0 in 294 s: `Test Files 9 passed (9)`, `Tests 54 passed (54)`, `1 flaky` (upstream's "should show login form", the first test after the app starts), `37 passed (4.6m)`, `WFND.D4.DV.J4.A1: 29/29 (FE)`, `WFND.D4.DV.J4.A2: 6/6 (FE)`, `WFND.D4.DV.J4.A3: 2/2 (FE)`, `Untagged end-to-end tests (FE): 2` (upstream's two login tests).
- `make test-docker TEST_PROJECT=rce-lazyoff-full` (a brand-new cold cache) exited 0 in 284 s, with the same counts; its `1 flaky` was upstream's "should login success". So with the loop gone, a cold cache is no slower than the warm one Step 3 added; whether to keep that volume is raised as its own decision.
- Afterwards no container of either test project was left.

**Decision: the test stack is fully throwaway again** (2026-12-10, option A of two). The warm cache of Step 3 (2026-12-09) existed only to dodge the reload loop; with the loop fixed, a cold full run took 284 s against 294 s warm, so it no longer earned its place (AGENTS.md 4.6). `docker-compose.test.yml` puts an anonymous volume over `.turbopack/` again, thrown away with the stack like `src/.umi/`; the Makefile lost `TEST_CACHE_VOLUME` and its two `docker volume create` lines; the volume `react-clean-example-test-turbopack-cache` was deleted. The options weighed: A, remove it: about 15 lines fewer, one rule with no exception, as in the backend's test stack, nothing to go stale, 8/10, chosen; B, keep it: an exception and 15 lines for no measured gain, which the README would have to explain, 5/10.
- `make test-docker` afterwards exited 0 in 312 s: `Test Files 9 passed (9)`, `Tests 54 passed (54)`, `1 flaky` (upstream's "should login success"), `37 passed (4.9m)`, `WFND.D4.DV.J4.A1: 29/29 (FE)`, `WFND.D4.DV.J4.A2: 6/6 (FE)`, `WFND.D4.DV.J4.A3: 2/2 (FE)`, `Untagged end-to-end tests (FE): 2`; Docker listed no container or volume of `react-clean-example-test` afterwards.

### Step 6: the Dev Container (WFND.D3.DV.J3.A1)

- Files: `.devcontainer/devcontainer.json`: `dockerComposeFile` pointing at `docker-compose.yml`, `service: "app"`, `workspaceFolder: "/workspace/app"`, `shutdownAction: "none"` (so closing VS Code leaves `make upd`'s app alone), and the Biome extension under `customizations.vscode.extensions`.
- Its human check was waived by the human maintainer on 2026-12-10 (see "Human checks").

**Results (2026-12-10):**
- The Dev Containers tool names the Compose project, in order: `COMPOSE_PROJECT_NAME` from its environment or from `.env` in its working folder; else the Compose file's top-level `name:`; else, for a Compose file outside `.devcontainer/`, the name of the folder holding it; and it joins an already running container of that project (`up -d --no-recreate`), or starts one (`getProjectName` in https://github.com/devcontainers/cli/blob/main/src/spec-node/dockerCompose.ts; the containers.dev reference doesn't state it). So "Reopen in Container" joins `make upd`'s app only while the folder happens to be called `react-clean-example`; cloned into any other folder, it would start a second app beside it, with Step 1's port and cache-lock clash. `docker-compose.yml` now has `name: ${APP_SERVICE_NAME:-react-clean-example}`, the name the Makefile passes with `-p`, which still wins (the test stack keeps its own name).
- `docker compose config` printed `name: react-clean-example`, with `.env` and without it.
- `biome lint .devcontainer docker-compose.yml` and `biome format .devcontainer`: `No fixes applied.`, no errors.
- "Reopen in Container" itself isn't checked by hand: the human maintainer waived that check on 2026-12-10, as it would only confirm what the research above shows.

### Step 7: hooks without npm (WFND.D3.DV.J3.A2)

- Files:
  - `.pre-commit-config.yaml`: local hooks `make check` (stage pre-commit) and `make test-docker` (stage pre-push); a commit-msg hook running commitlint in the container (upstream's `.husky/commit-msg` does this today); the backend's pre-commit-hooks v6.0.0 basics.
  - Upstream touch: `package.json`'s `prepare` script drops `npx husky &&`, keeping `max setup`, so installing dependencies in the image never takes over git's hooks. `.husky/` stays in place, no longer called (AGENTS.md 3.1: nothing upstream is deleted); `husky` and `lint-staged` stay installed.
- Checked by human check 4.

**Decision: formatting is checked read-only, in a hook of its own** (2026-12-10, option A of four). Upstream's husky hook ran `lint-staged`, which rewrote the staged code files with `biome check --write` (`.lintstagedrc`: `.js`, `.jsx`, `.ts`, `.tsx`, `.css`, `.less`, and Markdown under `src/`); `make check` only lints, so replacing husky would have dropped the formatting check. A read-only `biome check` on the whole project passed every code file but flagged 18 Markdown and YAML files that lint-staged never covered (`logs/plan1-step7-biome-check.log`). The options weighed: A, a read-only `make format-check path=` hook on the same staged files, and `make format path=` to fix on request: lint-staged's scope, nothing rewritten behind the developer's back (AGENTS.md 1.1), `make check` unchanged, 8/10, chosen; B, the same hook with `--write`, as lint-staged did: files change without being asked, 6/10; C, `make check` runs `biome check` over the whole project: fails today until upstream's Markdown and YAML are excluded or reformatted, and changes what WFND.D2.DV.J2.A1 says, 5/10; D, no formatting check: drift, 2/10.

**Results so far (2026-12-10):**
- Corrected on 2026-12-10: `.git/config` does set `core.hooksPath = .husky/_` (its line 6), written by husky during an earlier `npm install` on this machine; the first look searched only the three lines after `[core]` and missed it. Found when `pre-commit install` refused: `[ERROR] Cowardly refusing to install hooks with core.hooksPath set.` A clone that never ran `npm install` on the machine has no such setting; one that did needs it removed once, before `pre-commit install` (human check 4, step 1). The pre-commit tool wasn't installed on the machine yet.
- Only `.devcontainer/devcontainer.json` holds comments, so `check-json` skips it; `docker-compose.test.yml`'s `!reset` isn't plain YAML, so `check-yaml` skips it, as the backend's does.
- RED: `make format-check path=src/app.tsx`, `make format path=src/app.tsx` and `make commitlint msg=logs/x` each printed `make: *** No rule to make target '...'.  Stop.` and exited 2.
- GREEN:
  - `make format-check path="src/app.tsx e2e/safety-net/shell.spec.ts e2e/reporters/story-counts.ts"` exited 0: `Checked 3 files ... No fixes applied.`; `make format-check path=logs/plan1-probe-login.cjs` (a file Biome skips) exited 0: `Checked 0 files`; `make format-check` with no path refused and exited 2.
  - On a throwaway, badly formatted `e2e/zz-format-probe.ts` (deleted afterwards): `make format-check` exited 2 with Biome's diff (`{a:1,   b:"two"}` to `{ a: 1, b: 'two' };`) and `Found 1 error.`; `make format` exited 0, `Fixed 1 file.`; `make format-check` then exited 0.
  - `make commitlint msg=logs/plan1-step7-msg-good.txt` (`feat(docker): run the app with Docker only (v0.2.0)`) exited 0; `make commitlint msg=logs/plan1-step7-msg-bad.txt` (`added some docker stuff`) exited 2 with `✖ subject may not be empty [subject-empty]`, `✖ type may not be empty [type-empty]`; `make commitlint` with no msg refused and exited 2.
- `package.json`'s `prepare` is now `max setup` (upstream touch: `npx husky && ` dropped). The image rebuilt from it (`npm ci`: `added 1976 packages`), and `make check` exited 0 in 414 s, rebuild included: `Checked 331 files ... Found 2 warnings.` (the 2 known ones), `Tests 54 passed (54)`.
- **Decision: no commit straight on a main branch, as in the backend** (2026-12-10, option A of two). `no-commit-to-branch` refuses a commit on `develop`, `dev`, `master` or `main`, with the backend's own arguments. It's the local half of protecting `master`: it can't stop anyone else, and it does nothing until `pre-commit install` has run; GitHub's branch protection, the server-side half, is a separate decision (parked by the human maintainer on 2026-12-08). The options weighed: A, add it: 2 lines, the same guard as the backend, and the Commit Protocol already starts with a branch, 8/10, chosen; B, leave it to GitHub's branch protection alone: a commit on `master` caught only at push time, and only once that protection exists, 4/10.
- `python3 -I -c "import yaml; ..."` parsed `.pre-commit-config.yaml`: install types `pre-commit`, `commit-msg`, `pre-push`; local hooks `code-check`, `format-check`, `commitlint` (commit-msg), `test-docker` (pre-push); pre-commit-hooks v6.0.0's ten basics, `no-commit-to-branch` included. The hooks themselves run in human check 4, once the pre-commit tool is installed.

### Step 8: documentation

- `README.md`: a new section at the top, "Running with Docker" (the make targets) and the Commit Protocol (the backend's, adapted, AGENTS.md 1.4); upstream's text below it unchanged (AGENTS.md 3.4).
- The `WFND` stories file's status columns, from a full `make test-docker`.
- `CHANGELOG.md`, created at the plan's commit.

**Results so far (2026-12-10):**
- `README.md`: "Running with Docker" (every make target, one block each, with what it does and how long it takes) and "How to Commit" (installing the hooks, a list of what each hook does, and the backend's Commit Protocol with this repository's times), added under the existing intro, above the production readiness checklist; upstream's text below the `---` unchanged. The hooks are listed rather than tabled (AGENTS.md 7).
- `.gitignore` already covers everything the app and the tests write into the project folder (`dist/`, `.turbopack/`, `src/.umi/`, `e2e-out/`, `logs/`, `.env`, `.secrets`, `node_modules/`), so the protocol's `git add .` picks up none of it (`git check-ignore`).
- The stories file's status columns were updated after each GREEN, the Tests passing column copied from `make test-docker` on 2026-12-10.
- `CHANGELOG.md` is drafted with the plan's commit.

### Step 9: GitHub checks every pull request (WFND.D3.DV.J3.A3)

Added on 2026-12-10, at the human maintainer's call: `master`'s protection has to make GitHub itself run the tests and refuse a merge that fails them, not only trust each developer's hooks.

- **`master`'s ruleset**, set by the human maintainer in GitHub's settings on 2026-12-10, imported from the backend's (exported as `.github/workflows/protect-master.json` in the backend's folder): name `protect-master`, `enforcement: active`, target `refs/heads/master`, `bypass_actors: []` (no one may bypass it, the owner and any AI agent using the owner's login included), and the rules `deletion`, `non_fast_forward` (no force push), `required_linear_history`, `pull_request` (0 approvals, since no one can approve their own pull request; `allowed_merge_methods: ["squash"]`, the Commit Protocol's) and `required_status_checks`, requiring a check named `build-and-test`, from GitHub Actions (`integration_id` 15368), on a branch up to date with `master` (`strict_required_status_checks_policy: true`). The rule types are GitHub's (https://docs.github.com/en/rest/repos/rules). The backend's README and wiki don't yet record that its ruleset exists.
- **Found:** as imported, the ruleset would have blocked every pull request forever, because the frontend had no `build-and-test` check: upstream's workflows report `lint`, `tsc`, `build`, `antd-cli`, `react-doctor` and others. Removing the required check was weighed and refused by the human maintainer: it would defeat the protection's purpose. So the frontend gets its own `build-and-test`.
- **Files:** `.github/workflows/build-and-test.yml`, new, beside upstream's workflows, which stay unchanged (AGENTS.md 3.1) and still run, but aren't required. It mirrors the backend's `ci.yaml`: on every push and pull request, one job named `build-and-test` on `ubuntu-latest`: `actions/checkout@v6` (the backend's version), then `make check`, then `make test-docker`. One line more than the backend's: `permissions: contents: read`, so the job's token can read the code and nothing else ("all of those that are not specified are set to `none`", https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax; WSEC.D7.DV.J1.A2's least permissions).
- **Uncertain, proved by the first pull request:** that the image fits on GitHub's runner. A public repository's Ubuntu runner has 4 CPUs, 16 GB of RAM and 14 GB of SSD (https://docs.github.com/en/actions/reference/runners/github-hosted-runners#standard-github-hosted-runners-for-public-repositories), and the image is about 6.7 GB; how much of the 14 GB the runner's own software already uses isn't stated. The Makefile already copes with the runner's user id (1001), from the decision of 2026-12-08.
- **Results so far (2026-12-10):** `python3 -I -c "import yaml; ..."` parsed the workflow: `on: ['push', 'pull_request']`, `permissions: {'contents': 'read'}`, job `build-and-test` on `ubuntu-latest` with `actions/checkout@v6`, `make check`, `make test-docker`. It can't run before it's pushed: plan 1's own pull request is its first run, and its result is human check 6.
- **First run on GitHub (2026-12-10), RED:** plan 1's commit (`eed1ead0`, branch `feature/docker-safety-net`, every pre-commit hook and the pre-push `make test-docker` passed locally) failed `build-and-test` on both the push and the pull request, after about 2.5 minutes. Upstream's checks passed, except `surge-preview`, which needs a deploy secret this fork doesn't have and isn't required.
- **Cause:** `make check`'s `tsc --noEmit` needs Umi's generated types in `src/.umi/` (what `@umijs/max` exports, such as `history`). A fresh clone, like GitHub's runner, has no `src/.umi/`: upstream makes it in `npm install`'s `prepare` step (`max setup`), which the image skips (`--ignore-scripts`), and the developer's folder always had it from running the app. Reproduced on a copy of the project without its generated folders (`rsync` excluding `node_modules`, `src/.umi`, `dist`, `.turbopack`, `e2e-out`, `logs`, `.env`, `.git`): `make check` exited 2, with 78 `error TS` lines, starting `src/app.tsx(5,10): error TS2305: Module '"@umijs/max"' has no exported member 'history'.` The unit tests don't need `src/.umi/`, so `make test-docker` never showed it.
- **Fix:** `make check` runs `max setup` (upstream's own command) before `tsc`; it writes only into `src/.umi/`, which git ignores.
- **GREEN, locally:** on the same clean copy, `make check` exited 0 (`==> max setup`, then `tsc --noEmit` clean, `Tests 54 passed (54)`), and `src/.umi/` then held `exports.ts`; in the developer's folder, `make check` also exited 0. A full `make test-docker` on the clean copy was started that day, but its result was lost when the session ended.
- **GREEN on a fresh clean copy (2026-12-11):** the same `rsync` copy, then `PROJECT_NAME=rce-freshclone make check` and `PROJECT_NAME=rce-freshclone make test-docker`, both exited 0, 301 s in all (logs `logs/plan1-freshclone-check.log` and `logs/plan1-freshclone-test-docker.log`, not committed): `==> max setup (Umi's generated types, for tsc)`, `tsc --noEmit` clean, `Tests 54 passed (54)`; then `Test Files 9 passed (9)`, `Tests 54 passed (54)`, `Running 38 tests using 1 worker`, `38 passed (3.9m)`, `WFND.D4.DV.J4.A1: 29/29 (FE)`, `WFND.D4.DV.J4.A2: 6/6 (FE)`, `WFND.D4.DV.J4.A3: 2/2 (FE)`, `Untagged end-to-end tests (FE): 2`. No container of the clean copy's projects was left.
- **Cause confirmed from GitHub's own log (2026-12-11):** `gh run view --log` and `--log-failed` printed nothing for run `48585153248`, so the job's log was fetched directly with `gh api repos/Kgotso-Koete/react-clean-example/actions/jobs/149289438703/logs > logs/plan1-ci-job.log` (not committed). GitHub built the image in about 2 minutes (`Image react-clean-example-app Built`), then `make check`'s `tsc --noEmit` failed with 78 `error TS` lines, starting `src/app.tsx(4,15): error TS2305: Module '"@umijs/max"' has no exported member 'RequestConfig'.`, then `make: *** [Makefile:96: check] Error 1`: the same 78 errors as on the clean copy. `make test-docker` hasn't yet run on GitHub's runner.
- **GREEN on GitHub (2026-12-11 to 2026-12-14):** after the fix's push, `gh pr checks` showed `build-and-test/build-and-test (push)` passing in 6m32s and `build-and-test/build-and-test (pull_request)` in 5m30s: human check 6 passed. Upstream's checks passed too, except `surge-preview` (failed in 5 s) and the two `CI/build (22, macOS-latest)` jobs (cancelled at 15 minutes).
- **Decision: no red check before a merge, so upstream's "Preview Deploy" is switched off in its file** (2026-12-14, the human maintainer's call: "merging red branches opens the door to some very bad practices"; option B of three, chosen over A, `gh workflow disable "Preview Deploy"`, a GitHub setting outside the repository, 8/10 as the AI agent scored it, and C, skipping the job when no key exists, 7/10). `.github/workflows/preview-deploy.yml` (upstream touch, flagged) uploads every pull request's build to surge.sh, a free static-site host, with upstream's `SURGE_TOKEN` secret, which forks don't inherit; with `failOnError: true` it failed on every pull request. Its trigger (`workflow_run` after "Preview Build") is commented out, not the whole file: a workflow with no `on:` may be reported as an invalid workflow file, red in a new form. `workflow_dispatch:` takes its place, so the file stays valid, runs only by hand, and a fork with its own surge.sh key can restore the trigger. `python3 -I -c "import yaml; ..."` parsed it: `on: {'workflow_dispatch': None}`, job `deploy` unchanged.
- **Decision: upstream's `CI` build no longer runs on macOS** (2026-12-14, option A of three). `gh run view` on run `48758572491` showed why the `CI/build (22, macOS-latest)` jobs ended after 15 minutes: `The job was not acquired by Runner of type hosted even after multiple attempts`, with GitHub's note `Due to capacity constraints, jobs targeting macOS arm64 runners may experience longer queue times`. GitHub had no free macOS machine; the build never started, and the job failed by chance. `.github/workflows/ci.yml` (upstream touch, flagged): its build matrix drops `macOS-latest`, keeping Ubuntu and Windows, with a comment saying why. The options weighed: A, drop macOS: no more failures by chance, and the real checks run in Docker (`build-and-test`), the same on every system, 8/10, chosen; B, leave it: random red checks, re-run by hand, 2/10; C, switch off upstream's whole `CI` workflow: the bigger question of upstream's workflows, kept for its own decision, 6/10.
- **Committed as `f8c38e46` (2026-12-17)**, every pre-commit hook and the pre-push `make test-docker` passing (`37 passed`, `1 flaky`: upstream's "should login success"). On GitHub, `build-and-test` passed again (6m40s push, 6m46s pull request), and no macOS build ran: that change worked. But `surge-preview` failed again (`e2e CI/surge-preview (deploy) (push)`, 9 s).
- **Found: a `workflow_run` workflow always runs from `master`'s copy.** "Preview Deploy" isn't started by a push; it's started when "Preview Build" finishes (`on: workflow_run`), and for that event GitHub uses the workflow file on the default branch, never the pull request's: it "will only trigger a workflow run if the workflow file exists on the default branch", and its commit is the "last commit on default branch" (https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run, read through a summary, not verbatim; it matches what ran). So the commented-out trigger takes effect only once it's on `master`, while no pull request merges with a red check. The AI agent hadn't read how `workflow_run` behaves before saying the change would clean this pull request (AGENTS.md 6.2).
- **The bridge:** the human maintainer runs `gh workflow disable "Preview Deploy"`, a GitHub setting that stops the workflow being triggered at once ("Disabling a workflow allows you to stop a workflow from being triggered without having to delete the file from the repo", https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows). The red check stays attached to `f8c38e46`, so one more commit (this documentation, AGENTS.md 2.5 and the README's CI time) gives the pull request a clean set of checks before the merge. After the merge, `master`'s file runs only by hand, and `gh workflow enable "Preview Deploy"` hands control back to the file, with no GitHub setting hiding it.

## File summary

New: `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `docker-compose.test.yml`, `env.example`, `scripts/makefile/docker_env.sh`, `Makefile`, `e2e/reporters/story-counts.ts`, `e2e/safety-net/*.spec.ts`, `e2e/safety-net/fixtures.ts`, `.devcontainer/devcontainer.json`, `.pre-commit-config.yaml`, `.github/workflows/build-and-test.yml`. `CHANGELOG.md` gets the 0.2.0 entry.
Set outside the repository: `master`'s ruleset `protect-master`, in GitHub's settings (Step 9).
Changed (upstream touch, flagged): `playwright.config.ts` (one reporter line), `biome.json` (`e2e-out` and `logs` appended to `files.includes`' exclusions), `config/config.ts` (`lazyDynamicImports: false`, Step 5), `.github/workflows/preview-deploy.yml` (its trigger commented out, Step 9), `.github/workflows/ci.yml` (`macOS-latest` dropped from the build matrix, Step 9), `package.json` (`prepare`), `README.md` (a section added above upstream's text), `.gitignore` (`.env`, `.secrets`).

## Verification plan

- Each step's RED and GREEN, recorded with its exact command and result in this file.
- At the end: `make check` (every linter and unit test) and `make test-docker` (every unit, integration and end-to-end test) pass; the reporter shows every `WFND.D4` story with its end-to-end counts and no untagged end-to-end test.
- The human checks below, on the developer's own machine.

## Human checks

The human checks start here. Each runs from this repository's root, in a terminal on the developer's own machine.

**Setup.** Docker, make, git and the pre-commit tool are installed. Node isn't needed; if the machine has Node, nothing here uses it, and check 1 shows that the app's Node comes from the image.

**Seeded data.** The fake API's two accounts, from `mock/user.ts`: `admin` / `ant.design` (admin role) and `user` / `ant.design` (user role).

**Who can do what.** `admin` sees the Admin menu and `/admin/sub-page`; `user` doesn't, and gets the 403 page there. The fake API remembers one login for the whole app, not one per browser tab, so the checks log in again whenever they change user.

**Setup steps, once.**

1. Install the pre-commit tool, with uv (https://docs.astral.sh/uv/guides/tools/#installing-tools). `uv tool install` puts a command-line tool in its own private environment and puts the command on your PATH.

   ```shell
   uv tool install pre-commit
   ```

   Expect: a line ending `Installed 1 executable: pre-commit`.

2. Stop any copy of the app already running, so the checks start from nothing. `make down` stops and removes the app's containers (`docker compose down -v --remove-orphans` for this project only).

   ```shell
   make down
   ```

   Expect: either `Container react-clean-example-app-1  Removed`, or no output if nothing was running.

### 1. One command starts the app; its Node is the image's; `admin` logs in and the dashboard loads once

**Why:** WFND.D1.DV.J1.A1 says the app starts with one command on a machine with no Node or npm; the Node version inside the container shows the app runs on the image's pinned Node, not the machine's. WFND.D1.DV.J1.A3: `make ps` and `make logs` show what it's doing. The dashboard loading once, and staying put, is the reload-loop fix (Step 5).

1. Start the app in the background. The first time, this builds the Docker image, which takes a few minutes.

   ```shell
   make upd
   ```

   Expect: the last line is `Container react-clean-example-app-1  Started`.

2. List the app's containers.

   ```shell
   make ps
   ```

   Expect: one row, `react-clean-example-app-1`, its STATUS starting `Up`, its PORTS `127.0.0.1:8000->8000/tcp` (on this machine only, never the network).

3. Ask the running container for its Node version. `docker compose -p react-clean-example` names this project; `exec app` runs a command inside the running `app` container; `node --version` prints Node's version.

   ```shell
   docker compose -p react-clean-example exec app node --version
   ```

   Expect: `v26.13.0`, whatever Node your machine has, or none.

4. Show the app's last 20 log lines and keep following them. `tail=20` sets how many earlier lines show first.

   ```shell
   make logs tail=20
   ```

   Expect: a line `utoo pack v1.5.31 ready in ...`. Press Ctrl-C to stop following; the app keeps running.

5. In the browser, open the login page:

   ```text
   http://127.0.0.1:8000/user/login
   ```

   Expect: "Ant Design", with the tabs "Account Login" and "Phone Login".

6. Log in as `admin`. Type the username:

   ```text
   admin
   ```

   the password:

   ```text
   ant.design
   ```

   and click "Login".

   Expect: after about 2 s the address becomes `http://127.0.0.1:8000/dashboard/analysis`; within about 10 s (the first visit compiles the page) the dashboard shows its cards, among them `门店销售额排名` ("store sales ranking"). Then nothing reloads: the address and the cards stay put for the next 30 s.

Leave the app running for check 2.

### 2. A saved change shows in the browser without rebuilding, and goes back out

**Why:** WFND.D1.DV.J1.A2: the project folder is shared with the container, so a saved file reaches the running app at once, with no image rebuild.

1. Log in as `admin`: open `http://127.0.0.1:8000/user/login`, type `admin` and `ant.design`, and click "Login" (as in check 1, step 6).

2. Open the Welcome page:

   ```text
   http://127.0.0.1:8000/welcome
   ```

   Expect: the heading `Welcome to Ant Design Pro V6🎉`.

3. In your editor, open [src/locales/en-US/pages.ts, line 28](../../src/locales/en-US/pages.ts#L28). Line 28 reads `'pages.welcome.celebrationTitle': 'Welcome to Ant Design Pro {v6}',`. Change the text in quotes to:

   ```text
   Welcome to Ant Design Pro {v6}, edited
   ```

   and save.

   Expect: within a few seconds, without pressing reload, the heading reads `Welcome to Ant Design Pro V6, edited🎉` (the 🎉 is drawn after the text).

4. Undo the change (Ctrl-Z in the editor) and save.

   Expect: the heading reads `Welcome to Ant Design Pro V6🎉` again. To prove the file is back as it was, show git's changes to it; `git diff --stat` lists changed files with a count of changed lines:

   ```shell
   git diff --stat src/locales/en-US/pages.ts
   ```

   Expect: no output.

### 3. Every check and test runs in Docker; one file runs in seconds; a full run leaves your app running and prints each story's counts

**Why:** WFND.D2.DV.J2.A1 (`make check`: every linter and unit test), A2 (`make test-docker`: every test, in a throwaway stack, never touching your app), A3 (one file, the fastest way its kind allows, and each command refusing the other's kind), A4 (the story counts at the end of every end-to-end run). Each command below ends with `; echo "exit code: $?"`: `;` runs the `echo` after the command whatever happened, and `$?` is the command's exit code (0 means it passed).

1. Every linter and every unit test.

   ```shell
   make check; echo "exit code: $?"
   ```

   Expect, in about 40 s: the headers `==> biome lint`, `==> max setup (Umi's generated types, for tsc)`, `==> tsc --noEmit`, `==> antd lint ./src`, `==> vitest run (unit tests)`; `Found 2 warnings.` (upstream's two `useMathMinMax`); `Scanned 238 files. Found 47 issues` (upstream's antd warnings); `Test Files  9 passed (9)` and `Tests  54 passed (54)`; `exit code: 0`.

2. One unit test file.

   ```shell
   make test-file path=src/app.test.tsx; echo "exit code: $?"
   ```

   Expect, in seconds: `Test Files  1 passed (1)`, `Tests  6 passed (6)`, `exit code: 0`.

3. An end-to-end file given to the unit-test command.

   ```shell
   make test-file path=e2e/login.spec.ts; echo "exit code: $?"
   ```

   Expect: `ERROR: e2e/login.spec.ts is an end-to-end test; run it with: make test-docker-file path=e2e/login.spec.ts`, then `exit code: 2`.

4. Every test, in the throwaway stack, while your app from check 1 keeps running.

   ```shell
   make test-docker; echo "exit code: $?"
   ```

   Expect, in about 5 minutes:
   - `Test Files  9 passed (9)` and `Tests  54 passed (54)` (Vitest);
   - `Running 38 tests using 1 worker`, then a summary of 38 end-to-end tests passed. Upstream's two login tests, the first to run, may show as `1 flaky` or `2 flaky`: they passed on a retry, because the new test app compiles each page on its first visit, longer than those tests wait;
   - then the story counts: `Story counts, end-to-end tests (FE):`, `WFND.D4.DV.J4.A1: 29/29 (FE)`, `WFND.D4.DV.J4.A2: 6/6 (FE)`, `WFND.D4.DV.J4.A3: 2/2 (FE)`, and `Untagged end-to-end tests (FE): 2`, listing upstream's `login.spec.ts › Login Page › should show login form` and `login.spec.ts › Login Page › should login success`;
   - `exit code: 0`.

5. Your app is still running, and the test stack is gone.

   ```shell
   make ps
   ```

   Expect: `react-clean-example-app-1`, STATUS `Up`, CREATED still before this check started. Then list every container of the test project, running or stopped; `--filter label=com.docker.compose.project=react-clean-example-test` keeps only that project's:

   ```shell
   docker ps -a --filter label=com.docker.compose.project=react-clean-example-test
   ```

   Expect: the header line only (`CONTAINER ID   IMAGE ...`), no container.

**WFND.D3.DV.J3.A1, the Dev Container, has no human check: waived by the human maintainer on 2026-12-10.** Driving VS Code by hand to confirm what Step 6's research already showed (the Dev Containers tool's own source, and `docker compose config` resolving the project name) cost more human time than it bought (`HUMANS.md`: human time is the true price).

### 4. The hooks are installed; plan 1's own commit and push run them

**Why:** WFND.D3.DV.J3.A2: commits are checked automatically by hooks that need no npm. Each hook's command went RED and GREEN in Step 7, so the only things left for a human are installing the hooks, which no test can do, and seeing them run on a real commit. Plan 1's own commit and push, through the Commit Protocol, are that real run: the pre-commit hooks and commitlint on `git commit`, `make test-docker` on `git push`. Trying the hooks with throwaway commits was dropped by the human maintainer on 2026-12-10 (AGENTS.md 1.3: a human checks only what tests and automation can't).

1. Take git's hooks back from husky. An earlier `npm install` on this machine let husky point git at its own hooks folder (`core.hooksPath = .husky/_` in [.git/config](../../.git/config)), and the pre-commit tool refuses to install while that's set. `git config --unset-all core.hooksPath` removes that setting from this repository's own git settings only; git then uses its usual `.git/hooks/` folder again.

   ```shell
   git config --unset-all core.hooksPath
   ```

   Expect: no output. (If it was never set, git exits with code 5 and prints nothing; that's fine too.)

2. Install the three hooks.

   ```shell
   pre-commit install
   ```

   Expect: `pre-commit installed at .git/hooks/pre-commit`, `pre-commit installed at .git/hooks/commit-msg`, `pre-commit installed at .git/hooks/pre-push`.

3. Commit and push plan 1 through the Commit Protocol (README, "How to Commit").

   Expect: on `git commit`, every hook shows `Passed` or `Skipped` (the first time, pre-commit downloads pre-commit-hooks v6.0.0); on `git push`, `test-docker` runs for about 5 minutes and passes before anything is sent.

### 5. The safety net, by eye: the dashboard and the Admin menu for `admin`, the 403 for `user`, the login page when logged out

**Why:** WFND.D4.DV.J4.A1 and A2 pin these with end-to-end tests; this is the same behaviour seen with your own eyes in the app you use (`make upd`), so a passing test and the real page agree.

1. Log in as `admin`: open `http://127.0.0.1:8000/user/login`, type `admin` and `ant.design`, and click "Login".

   Expect: the analysis dashboard, with `门店销售额排名`; the left menu has an `Admin` item.

2. Log out: hover over `ProUser` at the top right, and click `退出登录` ("log out").

   Expect: the login page.

3. Log in as `user`. Type the username:

   ```text
   user
   ```

   the password `ant.design`, and click "Login".

   Expect: the analysis dashboard; the left menu has no `Admin` item (it starts `Welcome`, `Dashboard`).

4. Open the admin page by its address:

   ```text
   http://127.0.0.1:8000/admin/sub-page
   ```

   Expect: the address stays; the page shows `403` and `抱歉，你无权访问该页面` ("sorry, you have no access to this page"), not "This page can only be viewed by Admin".

5. Log out (hover over `ProUser`, click `退出登录`), then open:

   ```text
   http://127.0.0.1:8000/welcome
   ```

   Expect: the address becomes `http://127.0.0.1:8000/user/login?redirect=%2Fwelcome`, showing the login page: the app remembers where you were going.

### 6. GitHub runs `build-and-test` on plan 1's pull request, and it passes

**Why:** WFND.D3.DV.J3.A3: GitHub itself runs every check and test before `master` takes a change. Only GitHub can show this, so it's a human check; it's the Commit Protocol's own step 5 for plan 1's pull request. The ruleset itself was set, and seen, by the human maintainer in GitHub's settings (Step 9); trying a direct push to `master` was dropped on 2026-12-10, like check 4's throwaway commits.

1. At the Commit Protocol's step 5, watch the pull request's checks until they finish (`gh pr checks <PR number> --watch`).

   Expect, after about 7 minutes (GitHub's runner builds the image from nothing in about 2): `build-and-test` with `pass`. Upstream's own checks (`lint`, `tsc`, `build` and others) also show; they aren't required, so their result doesn't decide the merge.

Then carry on with the Commit Protocol's step 6, the merge.

**Results (2026-12-10, run by the human maintainer):**
- Setup: `uv tool install pre-commit` printed `Installed 1 executable: pre-commit` (pre-commit 4.7.0); `make down` removed the app's container and network.
- Check 1: the app started with `make upd`, and `admin` logged in to it.
- Check 2: the saved change showed at once, as `Welcome to Ant Design Pro V6, edited🎉`. The edit was then left in the file (`git diff --stat` showed `1 insertion(+), 1 deletion(-)`); the AI agent put it back.
- Check 3: `make check`: `exit code: 0`, `Found 2 warnings.`, `Scanned 238 files. Found 47 issues`, `Tests 54 passed (54)`. `make test-file path=src/app.test.tsx`: `Tests 6 passed (6)`, `exit code: 0`. `make test-file path=e2e/login.spec.ts`: the refusal naming `make test-docker-file`, `exit code: 2`. `make test-docker`: `Tests 54 passed (54)`, `2 flaky` (upstream's two login tests, passed on a retry), `36 passed (4.7m)`, the three story counts `29/29`, `6/6`, `2/2`, `Untagged end-to-end tests (FE): 2`, `exit code: 0`; afterwards `make ps` listed only the developer's app, `Up 20 minutes`, and Docker listed no container of `react-clean-example-test`.
- Check 4: `pre-commit install` first refused (`core.hooksPath` set by husky); step 1 was added for it. The hooks' real run is plan 1's own commit and push.
- Check 5: not run; the end-to-end tests (FE) pin the same pages.
- Check 6: passed on 2026-12-14 and 2026-12-17: `build-and-test/build-and-test (push)` and `(pull_request)` passed on plan 1's pull request (#2), in 6m32s and 5m30s, then 6m40s and 6m46s.

Human checks end here.
