#!/bin/bash
# Writes .env for the Docker stack. Called by the Makefile's docker-env target
# (run by `make upd` and `make up`), as the backend's script of the same name is
# (https://github.com/Kgotso-Koete/fastapi-clean-example, scripts/makefile/docker_env.sh).
# docker-compose.yml reads .env for its ${VAR:-default} values.
set -eu -o pipefail

{
  echo "# This .env file is generated automatically for DOCKER environment by Makefile."
  echo "# Do not edit it directly; edit env.example / .secrets and Makefile instead."
  echo
  cat env.example
  if [ -f .secrets ]; then
    echo
    echo "# --- secrets from .secrets (not committed) ---"
    cat .secrets
    echo # guarantee a trailing newline even if .secrets' last line lacks one
  fi
  # The developer's own user and group ids, read from whoever runs make. The
  # image runs the app as these ids, so every file the app writes into the
  # shared project folder belongs to the developer, never to root
  # (docs/plans/1-docker-safety-net.md, decision of 2026-12-08). Written last,
  # so they win over anything set above (.env parsing is last-value-wins).
  echo
  echo "# --- the developer's own ids, from id -u and id -g ---"
  echo "HOST_UID=$(id -u)"
  echo "HOST_GID=$(id -g)"
} > .env

# The folder inside the project where the stacks put a volume of their own
# (node_modules). When it's missing, Docker creates it in the project folder
# owned by root; creating it here, as the developer, keeps it the developer's
# on a fresh clone. (Until plan 2's Step 7 removed Umi, the test stack also
# had volumes over .turbopack and src/.umi, made here too.)
mkdir -p node_modules
