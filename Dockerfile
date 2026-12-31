# The development image: Node, the project's npm dependencies and Playwright's
# browsers, so a developer needs no Node or npm on their machine
# (docs/plans/1-docker-safety-net.md, WFND.D1.DV.J1.A1).
#
# The source code is NOT copied in: docker-compose.yml shares the project folder
# with the container at /workspace/app, so a saved file shows in the running app
# without a rebuild (WFND.D1.DV.J1.A2). The image only holds what the folder
# doesn't: the dependencies, in /workspace/node_modules, one folder ABOVE the
# project, outside the shared folder, as the backend keeps its packages in the
# image's /usr/local. Node looks for a package by walking up from the importing
# file (/workspace/app/src/... -> /workspace/app/node_modules -> /workspace/node_modules),
# so it finds them there, and nothing has to be copied when a container starts.

# Pinned to an exact version: Playwright's docs say to always pin the image, and
# its version must match @playwright/test in package-lock.json (1.64.1), or
# Playwright "will be unable to locate browser executables"
# (https://playwright.dev/docs/docker#image-tags). It ships Node 26.13.0, which
# meets package.json's "node": ">=22.0.0" (checked in the plan's Step 0).
FROM mcr.microsoft.com/playwright:v1.64.1-noble

# The developer's own user and group ids, passed in by docker-compose.yml from
# the .env file that `make docker-env` writes (`id -u`, `id -g`). The container
# runs as that id, so every file the app writes into the shared project folder
# (Vite's cache, test reports) belongs to the developer, never to root
# (the plan's decision of 2026-12-08, option C). 1000 is only a fallback.
ARG HOST_UID=1000
ARG HOST_GID=1000

# A user named "developer" with those ids. --non-unique lets the ids repeat ones
# the image already has (it ships "ubuntu" as 1000 and "pwuser" as 1001), so
# any developer's id works. /workspace is created owned by them, before npm
# writes to it. /workspace/app/node_modules is created empty: docker-compose.yml
# puts an empty volume there, so a node_modules folder on the developer's
# machine (installed by another Node) is never seen; the volume takes this
# folder's owner, so Vite can write its cache (node_modules/.vite) into it.
RUN groupadd --non-unique --gid "${HOST_GID}" developer \
    && useradd --non-unique --uid "${HOST_UID}" --gid "${HOST_GID}" \
       --create-home --shell /bin/bash developer \
    && mkdir -p /workspace/app/node_modules \
    && chown -R developer:developer /workspace

USER developer
WORKDIR /workspace

# Only what npm needs to install, so this layer is rebuilt only when the
# dependencies change. .npmrc carries upstream's legacy-peer-deps=true.
COPY --chown=developer:developer package.json package-lock.json .npmrc ./

# `npm ci` installs exactly what package-lock.json says. --ignore-scripts skips
# any install-time script of the project's own, which would need the source
# code and its git history, neither of which is in the image while it installs
# (upstream's "prepare" ran `max setup` until plan 2's Step 7 removed Umi).
# `npm rebuild` then runs the dependencies' own install scripts (esbuild's, for
# example), which --ignore-scripts also skipped.
RUN npm ci --ignore-scripts \
    && npm rebuild

# The API-types generator, with dependencies of its own in
# /workspace/tools/openapi-types (plan 2, Decision 20): openapi-typescript
# builds the types with TypeScript 5's compiler, which the app's TypeScript 7
# doesn't have, so the two never share a node_modules. Its own lock file pins
# both; `make api-types` runs it. It has no install scripts to skip or rerun.
COPY --chown=developer:developer tools/openapi-types/package.json tools/openapi-types/package-lock.json ./tools/openapi-types/
RUN npm ci --prefix ./tools/openapi-types

# The dependencies' commands (biome, tsc, vitest, playwright, vite...) by name.
# The Makefile calls them directly, never through npx: npx looks only in the
# project's own (empty) node_modules, and finding nothing it could download a
# package from the internet instead.
ENV PATH=/workspace/node_modules/.bin:$PATH

# The project folder, shared by docker-compose.yml.
WORKDIR /workspace/app

# Until plan 2's Step 7, Umi's dev server also wrote two folders into the
# project folder (its generated src/.umi and utoopack's .turbopack cache),
# made here so the test stack's volumes over them were the developer's.
# Vite writes only its cache, into node_modules/.vite, already a volume.

# Vite's development server listens on port 5173 on every interface
# (vite.config.ts's `server`); docker-compose.yml publishes it on 127.0.0.1
# only. Umi's listened on 8000 until plan 2's Step 7; that port is the
# backend's (Decision 22).
EXPOSE 5173

# `npm start` is upstream's own development command: since plan 2's Step 7,
# Vite's dev server, with the fake API (MSW, src/main/mocks/ since plan 3) on.
CMD ["npm", "start"]
