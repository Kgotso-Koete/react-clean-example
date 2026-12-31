# The developer's commands: run, check and test this frontend with only Docker,
# make and git on the machine, never npm (docs/plans/1-docker-safety-net.md).
# Mirrors the backend's Makefile target for target where they fit
# (https://github.com/Kgotso-Koete/fastapi-clean-example).

# Shell / Make config
# bash, stopping at the first failing command (-e), an unset variable (-u) or a
# failure anywhere in a pipe (pipefail).
SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c

# Don't echo each command before running it.
.SILENT:
MAKEFLAGS += --no-print-directory

# -----------------------------
# Variables
# -----------------------------
# The Compose project name, read from env.example/.secrets directly (not .env,
# which may not exist yet on a first run), as the backend does; falls back to
# the folder's name.
PROJECT_NAME ?= $(or $(shell grep -h '^APP_SERVICE_NAME=' env.example .secrets 2>/dev/null | tail -1 | cut -d= -f2),$(notdir $(abspath .)))

# The dev server's /api proxy to a running backend (env.example), read the
# same way. Set, docker-compose.backend.yml joins the backend's Docker network.
API_PROXY_TARGET ?= $(shell grep -h '^API_PROXY_TARGET=' env.example .secrets 2>/dev/null | tail -1 | cut -d= -f2)

# Every compose call names the project (-p), so `ps`, `logs` and `down` always
# see exactly what `upd` started, and never another project's containers.
DOCKER_COMPOSE := docker compose -p $(PROJECT_NAME)
# What `upd` and `up` start the app with: with API_PROXY_TARGET set, also
# docker-compose.backend.yml, so the app's container joins the backend's
# network. Only these two: the checks and tests run without the backend.
DOCKER_COMPOSE_APP := $(DOCKER_COMPOSE)$(if $(API_PROXY_TARGET), -f docker-compose.yml -f docker-compose.backend.yml)
DOCKER_ENV := scripts/makefile/docker_env.sh
OPEN_BROWSER := scripts/makefile/open_browser.sh

# The throwaway test stack, isolated by its own project name, as the backend's
# is: docker-compose.test.yml layered over docker-compose.yml.
TEST_PROJECT ?= $(PROJECT_NAME)-test
DC_TEST_DOCKER := docker compose \
	-p $(TEST_PROJECT) \
	-f docker-compose.yml \
	-f docker-compose.test.yml

# -----------------------------
# Running the app (WFND.D1.DV.J1.A1 to A3)
# -----------------------------
.PHONY: docker-env upd up down ps logs

# Writes .env from env.example, .secrets and the developer's own ids.
docker-env:
	$(DOCKER_ENV)

# Builds the image and starts the app in the background, at
# http://127.0.0.1:5173 (APP_PORT in env.example). --force-recreate starts a
# fresh container every time; --renew-anon-volumes gives it a fresh, empty
# volume over the project's node_modules, so no cache from an earlier run is
# carried over. Then opens it in your browser once it answers
# (scripts/makefile/open_browser.sh).
upd: docker-env
	$(DOCKER_COMPOSE_APP) up -d --build --force-recreate --renew-anon-volumes
	$(OPEN_BROWSER)

# The same, in the foreground: the app's output in this terminal, Ctrl-C stops
# it. The browser opener runs beside it (&), since `up` doesn't return; it
# waits a few seconds first, so it doesn't find the app this replaces.
up: docker-env
	(sleep 5 && $(OPEN_BROWSER)) &
	$(DOCKER_COMPOSE_APP) up --build --force-recreate --renew-anon-volumes

# Stops and removes the app's containers, and their anonymous volumes (-v), so
# no leftover node_modules volume or cache stays behind.
down:
	$(DOCKER_COMPOSE) down -v --remove-orphans

# Lists the app's containers.
ps:
	$(DOCKER_COMPOSE) ps

# Follows the app's logs (-f; Ctrl-C to stop). `service=app` narrows to one
# service; `tail=N` changes how many earlier lines are shown first (200).
logs:
	$(DOCKER_COMPOSE) logs -f --tail=$(or $(tail),200) $(strip $(service))

# -----------------------------
# Checking my work (WFND.D2.DV.J2.A1)
# -----------------------------
.PHONY: check

# Every linter, every import-contract check and the unit tests (FU) only, as
# the backend's `make check` runs them; no integration (FI) or end-to-end (FE)
# test, which belong to `make test-docker`. Runs in a one-off container
# (`run --rm`: removed afterwards; `--no-deps`: starts nothing else; `-T`: no
# terminal needed, so a git hook can run it; `--build`: rebuilds the image
# first if the dependencies changed, in seconds when they didn't), so it needs
# nothing running beforehand and never disturbs `make upd`'s app.
# Each tool is called by name from the image's PATH, never through npx (see the
# Dockerfile). The first failure stops the run and makes the command fail
# (bash -e), with that tool's own output:
#   1. biome lint: Biome's linter in its read-only form, which never rewrites a
#      file (`npm run biome` would: it runs `biome check --write`)
#   2. tsc --noEmit: the TypeScript type check, writing nothing. (Until plan
#      2's Step 7 removed Umi, `max setup` ran first to generate Umi's types
#      into src/.umi/, which a fresh clone doesn't have.)
#   3. antd lint ./src: antd's own checks (deprecated or problematic usage)
#   4. depcruise src: the boundary rules, the import-contract checks
#      (.dependency-cruiser.cjs; plan 3, Step 3; WMOD.D3.DV.J3.A1): which part
#      of src/ may import which. `--output-type err` prints only what breaks a
#      rule (the importing file, the imported file and the rule), and fails
#      with the number of broken rules.
#   5. vitest run --project unit --project architecture: the unit tests (FU),
#      in the browser, and the boundary rules' tests (FU), in Node; never the
#      integration tests (FI), the `integration` group, which make
#      test-docker runs (plan 3, Step 4; WMOD.D4.DV.J4.A2). A test's kind is
#      in its name: `*.int.test.ts(x)` is an integration test. Upstream's
#      Vitest tests are unit tests, since each fakes everything around the
#      code it tests. Each story's counts print at the end.
check: docker-env
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app bash -euc '\
		echo "==> biome lint"; biome lint; \
		echo "==> tsc --noEmit"; tsc --noEmit; \
		echo "==> antd lint ./src"; antd lint ./src; \
		echo "==> depcruise src (boundary rules)"; depcruise src --config .dependency-cruiser.cjs --output-type err; \
		echo "==> vitest run (unit tests)"; vitest run --project unit --project architecture'

# -----------------------------
# Testing (WFND.D2.DV.J2.A2, A3)
# -----------------------------
.PHONY: test-docker test-file test-docker-file test-unit test-integration

# Every test: unit, architecture and integration (Vitest's three groups,
# vitest.config.ts), then end-to-end (Playwright), in
# the throwaway test stack. Playwright starts the stack's own app (its
# webServer, `npm start`), never one started by hand (AGENTS.md 1.3). Both
# runners run even if the first fails, so one run shows every failure; the
# command fails if either did. Anything left from an earlier run is removed
# first, and the stack is removed afterwards whatever the result (down -v
# --remove-orphans), as the backend's test-docker-app does. End-to-end reports
# land in e2e-out/ in the project folder.
#
# Playwright runs one end-to-end test at a time (--workers=1, here and in
# test-docker-file). Plan 1 chose it because upstream's fake API remembered a
# single login for the whole server, so a test logging in as `user`, or logging
# out, beside an `admin` test changed who the `admin` test was logged in as
# (docs/plans/1-docker-safety-net.md, Step 5). Since plan 2's Step 2 the fake
# API (src/shared/mocks/ since plan 3) remembers one login per browser, and four workers
# passed every test three times running in Step 7, in half the time, but on
# an otherwise idle machine. One worker stays: the backend's Docker tests
# often run on the same machine at the same time, and four browsers beside
# them compete for CPU and memory, which makes tests time out now and then
# (docs/plans/2-replace-umi.md, Decision 26). Each test still logs in as
# whoever it needs at its own start.
test-docker: docker-env
	rc=0; \
	$(DC_TEST_DOCKER) down -v --remove-orphans >/dev/null 2>&1 || true; \
	$(DC_TEST_DOCKER) run --rm -T --build app bash -uc '\
		rc=0; \
		echo "==> vitest run (unit and integration tests)"; vitest run || rc=1; \
		echo "==> playwright test (end-to-end tests)"; playwright test --workers=1 || rc=1; \
		exit $$rc' \
		|| rc=$$?; \
	$(DC_TEST_DOCKER) down -v --remove-orphans; \
	exit $$rc

# One unit or integration test file or folder (a Vitest path under src/), in
# seconds, for a RED or GREEN: a one-off container in the developer's own
# project, as `make check` uses, with no app and no test stack started, e.g.:
#   make test-file path=src/base/app.test.tsx
# An end-to-end path (under e2e/) is refused: it needs the test stack's app.
test-file: docker-env
	case "$(strip $(path))" in \
	  "") echo 'ERROR: path is required, e.g. make test-file path=src/base/app.test.tsx' >&2; exit 2 ;; \
	  e2e/*|./e2e/*) echo 'ERROR: $(path) is an end-to-end test; run it with: make test-docker-file path=$(path)' >&2; exit 2 ;; \
	esac
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app vitest run $(path)

# One end-to-end test file or folder (a Playwright path under e2e/), in the
# throwaway test stack, which starts its own app, e.g.:
#   make test-docker-file path=e2e/login.spec.ts
# Any other path is refused: unit and integration tests run with make test-file.
# The full `make test-docker` still runs before every push.
test-docker-file: docker-env
	case "$(strip $(path))" in \
	  "") echo 'ERROR: path is required, e.g. make test-docker-file path=e2e/login.spec.ts' >&2; exit 2 ;; \
	  e2e/*|./e2e/*) ;; \
	  *) echo 'ERROR: $(path) is not an end-to-end test; run it with: make test-file path=$(path)' >&2; exit 2 ;; \
	esac
	rc=0; \
	$(DC_TEST_DOCKER) down -v --remove-orphans >/dev/null 2>&1 || true; \
	$(DC_TEST_DOCKER) run --rm -T --build app playwright test --workers=1 $(path) || rc=$$?; \
	$(DC_TEST_DOCKER) down -v --remove-orphans; \
	exit $$rc

# One unit's tests, naming it as the backend's `unit=` does (plan 3, Step 4;
# WMOD.D4.DV.J4.A1): `base` (upstream's code), `shared`, `main`, or a
# module's name (its folder in src/modules/). test-unit runs its unit tests
# (FU), test-integration its integration tests (FI), each with the story
# counts, e.g.:
#   make test-unit unit=shared
#   make test-integration unit=accounts
# Each unit's count, added up across all of them, equals the full run's,
# since every test file sits in exactly one unit's folder.
UNIT_PATH = $(if $(filter base shared main,$(unit)),src/$(unit)/,src/modules/$(unit)/)
test-unit: docker-env
	case "$(strip $(unit))" in \
	  "") echo 'ERROR: unit is required: base, shared, main or a module, e.g. make test-unit unit=shared' >&2; exit 2 ;; \
	esac
	test -d $(UNIT_PATH) || { echo 'ERROR: no unit $(unit): $(UNIT_PATH) does not exist' >&2; exit 2; }
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app vitest run --project unit $(UNIT_PATH)

test-integration: docker-env
	case "$(strip $(unit))" in \
	  "") echo 'ERROR: unit is required: base, shared, main or a module, e.g. make test-integration unit=accounts' >&2; exit 2 ;; \
	esac
	test -d $(UNIT_PATH) || { echo 'ERROR: no unit $(unit): $(UNIT_PATH) does not exist' >&2; exit 2; }
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app vitest run --project integration $(UNIT_PATH)

# -----------------------------
# Committing (WFND.D3.DV.J3.A2)
# -----------------------------
# The git hooks (.pre-commit-config.yaml) call these, as they call `make check`
# and `make test-docker`; each runs in a one-off container, like `make check`.
.PHONY: format-check format commitlint

# Checks that the files given are formatted as Biome formats them (and lints
# them, with their imports in order), changing nothing: `biome check` without
# --write only reports, with a diff of what it would change. The pre-commit
# hook runs it on the staged code files, the same files upstream's husky hook
# (lint-staged, .lintstagedrc) used to rewrite (docs/plans/1-docker-safety-net.md,
# Step 7). A file Biome is told to skip (biome.json) is passed over quietly
# (--no-errors-on-unmatched). e.g.:
#   make format-check path=src/base/app.tsx
format-check: docker-env
	case "$(strip $(path))" in \
	  "") echo 'ERROR: path is required, e.g. make format-check path=src/base/app.tsx' >&2; exit 2 ;; \
	esac
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app biome check --no-errors-on-unmatched $(path)

# Rewrites the files given as Biome formats them, the way lint-staged did
# (`biome check --write`: formatting, imports put in order, and the lint fixes
# Biome marks safe). It changes files, so it only runs when asked, never from a
# hook; run it on the files `make format-check` named, then look at the diff:
#   make format path="src/base/app.tsx src/base/access.ts"
format: docker-env
	case "$(strip $(path))" in \
	  "") echo 'ERROR: path is required, e.g. make format path=src/base/app.tsx' >&2; exit 2 ;; \
	esac
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app biome check --write --no-errors-on-unmatched $(path)

# Checks a commit message against the project's rules (.commitlintrc.js:
# Conventional Commits, such as `feat(scope): brief description`), as upstream's
# husky commit-msg hook did, but in the container. The commit-msg hook passes
# the file git wrote the message to:
#   make commitlint msg=.git/COMMIT_EDITMSG
commitlint: docker-env
	case "$(strip $(msg))" in \
	  "") echo 'ERROR: msg is required, e.g. make commitlint msg=.git/COMMIT_EDITMSG' >&2; exit 2 ;; \
	esac
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app commitlint --edit $(msg)

# -----------------------------
# Generating code (plan 2, Decisions 7 and 20)
# -----------------------------
.PHONY: api-types

# Writes the API's TypeScript types from its OpenAPI schema, the one way that
# file is ever written (never by hand). openapi-typescript runs from its own
# folder in the image, /workspace/tools/openapi-types, with the TypeScript 5
# it needs (the app runs TypeScript 7). It changes one file, the generated
# src/base/services/ant-design-pro/schema.generated.d.ts; the hand-written
# src/base/services/ant-design-pro/typings.d.ts gives its types the names the app
# uses (API.CurrentUser and so on). The schema is upstream's
# config/oneapi.json until the screens talk to the backend (plan 4):
#   make api-types
api-types: docker-env
	$(DOCKER_COMPOSE) run --rm --no-deps -T --build app \
		/workspace/tools/openapi-types/node_modules/.bin/openapi-typescript \
		config/oneapi.json \
		--output src/base/services/ant-design-pro/schema.generated.d.ts
