# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

This repository is a fork of https://github.com/ant-design/ant-design-pro, at its commit `c70e0d89`; upstream's own history is in its releases (https://github.com/ant-design/ant-design-pro/releases). Entries here start at the fork. `package.json`'s `version` is upstream's and doesn't track these versions.

## [0.3.1] - 2026-12-30: Plan 3's decisions and steps, for modules and DDD layers

No code changes: plan 3 and the stories it serves, committed before its first RED (AGENTS.md Clause 13.3).

**Backend:** none needed yet, as no screen calls it.

### Added

- **`docs/plans/3-modules-ddd-layers.md`:** the plan to give the frontend the backend's modular monolith shape, with layers inside each module and rules that enforce them, while the app looks and behaves as before. 15 decisions:
  - **Shape, mirroring the backend:** upstream's code moves under `src/base/` (Decision 3); our shell in `src/platform/` splits by direction into `src/shared/` and `src/main/` (Decisions 4 and 5); each module in `src/modules/<name>/` has the layers `domain`, `use-cases`, `infra`, `presentation` and `main` (Decision 9).
  - **Tools:** dependency-cruiser 18.9.1 for the boundary rules, with TypeScript raised from 7.0.2 to 7.1.2 (Decision 6); each Vitest test names its story with a tag, checked against the stories files (Decision 7); tests sit beside the code, and an integration test's name ends in `.int.test.tsx` (Decision 8).
  - **Registering modules:** one hand-written list, `src/main/modules.ts` (Decision 10); upstream's demo pages are one entry in it, which `DISPLAY_DEMO_PAGES` leaves out (Decision 11).
  - **The first module:** the account screens are one module, the counterpart of the backend's Identity (Decision 12), begun here as a small start of plan 4's stories: seeing and changing one's own profile (Decision 13).
  - **Upstream's lines:** plan 2's 45 import lines in 37 upstream files are renamed to the new folders (Decision 14), and the story that keeps upstream intact names the two kinds of line that change (Decision 15).
- **`docs/plans/user-stories/3-modules-user-stories.md`:** the stories plan 3 serves, under the new feature code `WMOD` (modules and layers), listed in `docs/plans/user-stories/README.md`.

### Changed

- **`docs/plans/0-production-readiness-roadmap.md`:** plan 3 comes before plan 8 (decided on 2026-12-26), and the rows for 0.3.0 and 0.3.1 in the table of backend versions.
- **`README.md` and `AGENTS.md`:** the time `make test-docker` takes, measured on 2026-12-26.
- **`AGENTS.md`:** Clause 9.10 brought in from the master copy (dated 30 December 2026): the Agentic AI carries out every human check itself, exactly as written, before handing them over, fixes what it finds, and removes checks that show nothing new. Its frontend note leaves how browser steps are simulated to plan 3's Step 8.

## [0.3.0] - 2026-12-26: Umi replaced by Vite, React Router and our own wiring

Plan 2 (`docs/plans/2-replace-umi.md`): Umi is gone, and the app looks and behaves as before. Umi's parts were taken away one at a time while the app still ran on Umi, each by a RED and a GREEN, and the build and the router last (Decision 9). The safety net's end-to-end tests (FE) passed at every step.

**Backend:** none needed yet, as no screen calls it. The app now sends its API calls to the backend's local address, `http://localhost:8000`, where the fake API answers them inside the browser.

**Human checks:** checks 1 and 2 (the app starts on Vite; nothing of Umi is left) were run by the human maintainer. Checks 3 to 9 were written and trimmed, then not run, by the maintainer's choice.

**Left behind in the browser (AGENTS.md Clause 6.12):** a language chosen under Umi, saved as `umi_locale`, is no longer read; the app saves it as `locale`.

### Added

- **`src/platform/`** (Decision 10), what the pages run on in Umi's place:
  - `router/`: React Router 8.5.5, with routes declared in code from upstream's unchanged `config/routes.ts` (Decisions 2 and 23), and our own `Link`, which draws nothing without an address, as Umi's did (Decision 27);
  - `layout/`: our own layout over ProLayout, ported from Umi's layout plugin, with the "no access" page shown in place, keeping the address, in the selected language (Decisions 4 and 12);
  - `auth/`: TanStack Query holds the logged-in user; one rule sends a logged-out visit to the login page, remembering where it was going (Decision 5);
  - `i18n/`: react-intl 13.0.0, upgraded from 3.12.1, with upstream's 8 languages (Decision 3);
  - `request.ts`: our own `request` on axios 1.20.0, with Umi's call shape and error handling (Decision 6);
  - `mocks/`: MSW 3.0.11 as the fake API, answering inside the browser and remembering who is logged in and the rules table in `localStorage` under `fake-api:` keys (Decisions 8 and 21).
- **Vite 8.4.4** builds and serves the app (Decision 1): `index.html`, `src/main.tsx`, `vite.config.ts`.
- **`tools/openapi-types/`:** openapi-typescript 7.13.0 in a small folder of its own, with its own TypeScript, to generate the API's types from the backend's OpenAPI schema (Decisions 7 and 20).
- **Files the app now serves itself** (WSEC.D5.DV.J1.A1, Decisions 28 to 30): the logo (`public/logo.svg`), the monitor page's world map (`public/maps/`, world-atlas 2.0.2, ISC, with its notice), and the AlibabaSans font (`public/fonts/`). No licence was found for the font; committing it to this public repository redistributes it, and the plan for the unlicensed files settles that (Decision 30). Ant Design's other pictures and the Welcome page's badges still load from outside servers (Decision 29).
- **End-to-end tests (FE)** in `e2e/safety-net/` for the new behaviour: the "no access" page in each language, the files the app serves itself with the internet blocked, and the rest of the switch; 54 in all.
- **Biome's `noRestrictedImports`** refuses any import of `umi` or `@umijs/*`, so `make check`, a commit and a pull request fail on one.

### Changed

- **The app's port is 5173**, Vite's own, so it never clashes with the backend's 8000 (Decision 22): `docker-compose.yml`, `docker-compose.test.yml`, `env.example`, `Makefile`, `scripts/makefile/docker_env.sh`, `Dockerfile` and `playwright.config.ts`.
- **Playwright fails the run on any flaky test**, a test that passes only on a retry (`failOnFlakyTests`, WFND.D2.DV.J2.A5, Decision 11). The end-to-end tests stay at one worker (Decision 26).
- **Upstream files ported off Umi** (upstream touches, under plan 2's exception): `src/app.tsx`, the 38 files that imported from `@umijs/max`, the 13 `service.ts` files (their import only), `src/services/ant-design-pro/`, `src/global.less` (the font's addresses), the footer, which names Vite and React Router where it named Umi and Utoo (Decision 24), the 403 page, both languages' `pages.ts`, `package.json`'s scripts, which now run Vite (Decision 25), `biome.json`, `vitest.config.ts` and `.gitignore`.
- **`.gitignore` and `biome.json`:** HTML exports of the plans and stories (`docs/plans/**/*.html`), made from an editor's preview, are neither committed nor linted; the markdown files are the records.
- **`AGENTS.md` and `HUMANS.md`:** brought in from the master copy in the backend, as a working agreement in the form of a contract.

### Removed

- **Umi:** `@umijs/max`, `@umijs/lint`, `@umijs/max-plugin-openapi`, `@umijs/request-record`, and the `overrides` for Umi's packages; `config/config.ts`, `config/proxy.ts`, `config/md-raw-loader.cjs` and `src/.umi/`.
- **Umi's fake API:** `mock/` and the 13 `_mock.ts` files, replaced by MSW's handlers, with `express`, `@types/express` and `swagger-ui-dist`, which only they and Umi's plugins used.

**Still open** (plan 2's results): a rare flaky logout test; on a phone, the menu drawer stays open after a page is picked (as upstream's code does), a new page keeps the last page's scroll position, and three pages are wider than the screen; the Welcome page's `react.review` badge doesn't load; upstream's texts that still teach Umi, and `scripts/i18n-remove.js`, which writes Umi imports.

## [0.2.2] - 2026-12-18: Plan 2's decisions and steps, to replace Umi

No code changes: plan 2 and the stories it serves, committed before its first RED (`AGENTS.md` 1.4).

**Backend:** none needed yet, as no screen calls it.

### Added

- **`docs/plans/2-replace-umi.md`:** the plan to replace Umi with our own wiring, so the app looks and behaves the same and nothing of Umi stays. 18 decisions:
  - **Tools:** Vite; React Router 7, with routes declared in code; react-intl, upgraded from 3.12.1; our own layout over ProLayout; TanStack Query for the logged-in user; an axios `request` with Umi's call shape; openapi-typescript for the API types; MSW as the fake API.
  - **Approach:** Umi's parts come off one at a time while the app runs on Umi, with the build and router last; the new code lives in `src/platform/`; a flaky test fails the run.
  - **Behaviour:** the "no access" page shows in the selected language.
  - **Languages:** English, Afrikaans, isiZulu and Sesotho in a plan 8 that runs straight after.
  - **Deferred:** analytics and Umi's production-only build features, to the roadmap.
  - **The API's address:** the app and the API on separate subdomains of the operator's own domain.

  The plan also has its research (four reference repositories, and an inventory of what Umi does here, kept in the git-ignored `ai_research/plan2/`) and steps 0 to 8.
- **Stories plan 2 serves**, in their own domains (plan 2 is not user-facing):
  - WFND.D2.DV.J2.A5: a flaky test fails the run.
  - WFND.D4.DV.J4.A4: the site looks the same after the switch, compared by screenshot.
  - WADM.D4.US.J4.A2: a page my role can't open says so in my language.
- **`docs/plans/0-production-readiness-roadmap.md` and the README checklist:** an "Analytics" item, and the production-build item now owns Umi's `exportStatic` and `manifest`.

### Changed

- **WSEC.D2.AT.J2.A4 and the roadmap:** the app reaches the API at a separate subdomain of the operator's own domain (such as `app.example.com` and `api.example.com`), never two default platform addresses such as `vercel.app` and `herokuapp.com`, which browsers treat as different sites. The roadmap's "one HTTPS address" item became "subdomains of one domain, over HTTPS".
- **`docs/plans/1-docker-safety-net.md`:** its list of plans gains plan 8, the South African languages, which runs straight after plan 2.
- **`biome.json` and `tsconfig.json`** (upstream touches): Biome and `tsc` skip `ai_research/`, the git-ignored folder where reference repositories are downloaded for research (AGENTS.md 6.2). With plan 2's four repositories in it, `make check` linted their code and failed with 3,486 errors that weren't ours; `biome.json` already skipped `e2e-out/` and `logs/` for the same reason.

## [0.2.1] - 2026-12-17: Plan 1 closed, and upstream's Alibaba-hosted files planned out

No code changes: records left over from plan 1, and one decision.

**Backend:** none needed yet, as no screen calls it.

### Added

- **`docs/plans/user-stories/7-security-user-stories.md`:** threat `WSEC.D5.T12`: every page sends each visitor's IP address to Alibaba's servers for upstream's fonts, logo and pictures, and looks broken when they can't be reached. Decided: plan 2 moves those files into the app itself, since it ports every page anyway; story `WSEC.D5.DV.J1.A1` gains that criterion. Plan 1's line for plan 2 says so, and that the no-internet end-to-end test (FE) then needs another request to watch.

### Fixed

- **`WSEC.D5.DV.J1.A1`:** a criterion said the safety net catches a page that starts calling a new outside service. It blocks the request; a test fails only if the page then stops working.
- **`docs/plans/1-docker-safety-net.md`:** status "done", with the merge commit.
- **`docs/plans/0-production-readiness-roadmap.md`:** the version table gains 0.2.0, missed in that release, and 0.2.1.
- **`CHANGELOG.md` 0.1.0:** the organization roles are `WORG.D5`, not `WORG.D4`.
- **`AGENTS.md`:** details plan 1 made stale. The commands the AI agent runs are now the `make` targets (1.3, 1.5); the real entrypoint is `make upd` (1.2); the pre-commit hook checks formatting without rewriting files (1.1); the README's Commit Protocol, `CHANGELOG.md`, `docker-compose.yml` and the roadmap exist (1.4, 5.4, 6.3).

## [0.2.0] - 2026-12-10: Docker-first, and a safety net before Umi is replaced

Plan 1 (`docs/plans/1-docker-safety-net.md`, stories `WFND`): the app, every check and every test run in Docker through `make`, with no Node or npm on the machine; git hooks by the pre-commit tool replace husky; and 36 end-to-end tests pin every upstream page, the menu, the redirects and the access rule before plan 2 replaces Umi.

**Backend:** none needed yet, as no screen calls it.

### Added

- **Running with Docker:** `Dockerfile` (Playwright's image `v1.64.1-noble`, pinned, which brings Node 26; the dependencies installed into the image outside the shared project folder, so starting the app copies nothing; the container runs as the developer's own user id, so every file it writes is theirs), `.dockerignore`, `docker-compose.yml` (the app on `127.0.0.1` only; a Compose project name, so VS Code's Dev Container joins the same app), `env.example`, `scripts/makefile/docker_env.sh` and a `Makefile` mirroring the backend's: `upd`, `up`, `down`, `ps`, `logs`, `check`, `test-docker`, `test-file`, `test-docker-file`, `format-check`, `format` and `commitlint`. `make check` generates Umi's types (`max setup`) before its type check, since a fresh clone has none: the image skips upstream's `prepare` step, which made them.
- **A throwaway test stack:** `docker-compose.test.yml`, its own Compose project with no published port, its own copies of the folders the dev server writes, and `CI` set so the end-to-end tests always start their own app; `make test-docker` removes all of it after every run, and the developer's `make upd` app keeps running throughout. Playwright runs one end-to-end test at a time, because upstream's fake API remembers one login for the whole server.
- **The safety net:** `e2e/safety-net/`, 36 end-to-end tests: one per page route in `config/routes.ts` (29), the redirects, the Admin menu and its access rule, the logged-out redirect, and the internet blocked (each test fails only if its page then doesn't work; the chatbot's AI service is answered by a fake). Each test names its user story with Playwright's `tag` option.
- **Story counts:** `e2e/reporters/story-counts.ts` prints, at the end of every end-to-end run, how many end-to-end tests each story has and how many passed, and lists any test that names no story, so the stories files' "Tests passing" column is copied, never typed.
- **Git hooks by the pre-commit tool:** `.pre-commit-config.yaml`, as in the backend: `make check` and a read-only format check of the staged code files before each commit, commitlint on the message, `make test-docker` before each push, and the backend's basic file checks, `no-commit-to-branch` included.
- **GitHub checks every pull request:** `.github/workflows/build-and-test.yml` runs `make check` and `make test-docker` on every push and pull request, in a job named `build-and-test`, as the backend's is, with read-only permissions. `master`'s ruleset, imported from the backend's in GitHub's settings, requires it to pass before merging, refuses direct pushes, force pushes and deleting `master`, allows squash merges only, and lets no one bypass it. Upstream's workflows are unchanged and still run, but aren't required.
- **VS Code Dev Container:** `.devcontainer/devcontainer.json`, joining the running app's container, with Biome's extension.
- **`README.md`:** "Running with Docker" and "How to Commit", with the backend's Commit Protocol, above upstream's text.

### Changed

- **`config/config.ts`** (an upstream touch): `utoopack.devServer.lazyDynamicImports` is now `false`. With it on, a cold bundler cache sent the page into an endless reload loop after login (73 to 90 reloads in 90 s, the dashboard never showing); off, the dashboard showed in under 10 s every time.
- **`package.json`** (an upstream touch): `prepare` no longer runs `npx husky`, so installing dependencies never takes over git's hooks; `.husky/`, husky and lint-staged stay in place, no longer called.
- **`.github/workflows/preview-deploy.yml`** (an upstream touch): its trigger is commented out and it runs only by hand (`workflow_dispatch`). It uploads each pull request's build to upstream's surge.sh account with upstream's `SURGE_TOKEN` secret, which a fork doesn't have, so it failed on every pull request; no pull request merges with a red check.
- **`.github/workflows/ci.yml`** (an upstream touch): its build no longer runs on macOS. GitHub often had no free macOS machine for this repository ("The job was not acquired by Runner of type hosted even after multiple attempts"), so the job failed by chance; the app's real checks run in Docker (`build-and-test`), the same on every system.
- **`playwright.config.ts`** (an upstream touch): the story-count reporter added next to the HTML report.
- **`biome.json`** (an upstream touch): `e2e-out/` (Playwright's reports) and `logs/` (command output) are skipped, so `make check` doesn't fail on a test report's bundled JavaScript after a test run; upstream's own `npm run lint` had the same problem.
- **`.gitignore`:** ignores `.env` and `.secrets`.
- **`AGENTS.md`:** two new rules. 7: every file a human is asked to open is a clickable link with its line number. 2.5: before any RED or GREEN code, the AI agent re-reads `HUMANS.md` and `AGENTS.md`, because code is a liability and this repository is built for one developer to maintain, and an AI agent drifts from those documents during a session.

## [0.1.0] - 2026-12-07: The working agreement, plan 1 and the frontend's user stories

No code changes: the rules, the stories and the first plan, committed before any code as `AGENTS.md` 1.4 requires.

**Backend:** none needed yet, as no screen calls it. The stories were written against https://github.com/Kgotso-Koete/fastapi-clean-example 0.20.4 and its unmerged plan 17 branch.

### Added

- **`AGENTS.md`:** the working agreement between the human maintainer and AI agents, adapted from the backend's (https://github.com/Kgotso-Koete/fastapi-clean-example): the same rules, with this repository's tools and examples. Upstream's notes (formerly `CLAUDE.md`) are kept unchanged in its last section. Five new rules: in 3.1, upstream's pages and components are kept, never deleted, because this repository is also a component library; in 6.1, every mention of a test names its kind (unit, integration or end-to-end), because ambiguity about testing makes complexity harder to manage; in 6.1, a story waiting for the backend is greyed out and marked "⏳ Waits for the backend", written in full, so it's never mistaken for one we chose to put off; and in 6.1, a backend security story other than logging in and roles has its frontend story in `WSEC` only, never in a feature's stories file, because security work creates friction while features are built; and in 6.1, a frontend stories file that mirrors a backend one uses the backend's domain numbers, so a domain number means the same area in both repositories.
- **`HUMANS.md` and `humans.svg`:** copies of the backend's, which are the originals.
- **`docs/plans/1-docker-safety-net.md`:** plan 1, Docker-first (the app, checks and tests in containers through make, a Dev Container, git hooks by the pre-commit tool) and an end-to-end safety net pinning every upstream page before plan 2 replaces Umi.
- **`docs/plans/0-production-readiness-roadmap.md`:** the frontend's production-readiness roadmap, the last set of changes before the app ships, after plans 1 to 7. It also records which backend version each frontend version was checked against, and every release's entry here now has a **Backend:** line.
- **`docs/plans/user-stories/`:** the stories files for plan 1 (`WFND`), the account screens (`WACC`), the admin users screens (`WADM`), the organization screens (`WORG`, adapted from the backend's `ORG`) and security in the browser (`WSEC`, adapted from the backend's `SEC`, with its threat model). The platform and organization roles each get one role model in the app that matches the backend's (`WADM.D4`, `WORG.D5`), kept apart as the backend keeps them, with the attacker's side in `WSEC.D6`. `WSEC` follows every browser-facing part of the backend's `SEC`, domain for domain (its POPIA domain threat for threat, `WSEC.D5`), and adds the frontend's own supply chain (`WSEC.D7`); `WORG` follows `ORG` the same way, with a `WORG.D4` that has no screen because the app never calls the public API. Before this first commit, and as exceptions to "an ID never changes" granted by the human maintainer because none had been committed: two stories first drafted in `WADM`, an admin turning off a lost second factor and the admin record, moved to `WSEC` as `WSEC.D4.US.J4.A1` and `WSEC.D6.US.J1.A1`; and `WSEC`'s and `WORG`'s domains were renumbered to match the backend's. Also a README listing every feature code, the backend's `ORG` and `SEC` linked by URL rather than copied, so there's one source.

### Changed

- **`CLAUDE.md` removed, `AGENTS.md` now the real file:** upstream had `AGENTS.md` as a link to `CLAUDE.md`. Claude Code reads `AGENTS.md` itself when no `CLAUDE.md` exists (https://code.claude.com/docs/en/memory).
- **`README.md`** (a touch to an upstream file, additive): a short section about this fork above upstream's text, which stays unchanged, with the production readiness checklist mirroring the roadmap (`AGENTS.md` 6.3).
- **`.gitignore`:** ignores `logs/` (command output the human maintainer reads) and `ai_research/` (downloaded reference repositories).
