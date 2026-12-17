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
# (Umi's src/.umi/, test reports) belongs to the developer, never to root
# (the plan's decision of 2026-12-08, option C). 1000 is only a fallback.
ARG HOST_UID=1000
ARG HOST_GID=1000

# A user named "developer" with those ids. --non-unique lets the ids repeat ones
# the image already has (it ships "ubuntu" as 1000 and "pwuser" as 1001), so
# any developer's id works. /workspace is created owned by them, before npm
# writes to it. /workspace/app/node_modules is created empty: docker-compose.yml
# puts an empty volume there, so a node_modules folder on the developer's
# machine (installed by another Node) is never seen; the volume takes this
# folder's owner, so Umi can write its caches into it.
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
# the project's own "prepare" script (husky and `max setup`), which needs git and
# the source code, neither of which the image has; Umi runs its setup itself
# when the dev server starts. `npm rebuild` then runs the dependencies' own
# install scripts (esbuild's, for example), which --ignore-scripts also skipped.
RUN npm ci --ignore-scripts \
    && npm rebuild

# The dependencies' commands (biome, tsc, vitest, playwright, max...) by name.
# The Makefile calls them directly, never through npx: npx looks only in the
# project's own (empty) node_modules, and finding nothing it could download a
# package from the internet instead.
ENV PATH=/workspace/node_modules/.bin:$PATH

# The project folder, shared by docker-compose.yml.
WORKDIR /workspace/app

# The two folders the dev server writes into the project folder: Umi's
# generated code (src/.umi) and utoopack's locked cache (.turbopack). The test
# stack (docker-compose.test.yml) puts an empty volume of its own over each, so
# its app never writes where the developer's `make upd` app does; a new volume
# takes its owner from the folder here, so these make them the developer's.
RUN mkdir -p /workspace/app/src/.umi /workspace/app/.turbopack

# Umi's development server listens on port 8000 on every interface by default
# (DEFAULT_HOST 0.0.0.0 and DEFAULT_PORT 8000 in @umijs/preset-umi, checked in
# Step 0); docker-compose.yml publishes it on 127.0.0.1 only.
EXPOSE 8000

# `npm start` is upstream's own development command: Umi's dev server with the
# fake API (mock/) turned on (UMI_ENV=dev).
CMD ["npm", "start"]
