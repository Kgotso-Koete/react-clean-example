#!/bin/bash
# Opens the app in the developer's own browser once it answers. Called by the
# Makefile's upd and up targets. The app runs inside a container, which has no
# browser and no screen, so Vite can't open one itself (its server.open opens
# a browser on the machine it runs on); this runs on the developer's machine
# instead, with its own "open with the default browser" command: xdg-open on
# Linux, open on macOS. Where neither works (no desktop, as over SSH), it
# prints the address instead, and never fails the make target.
set -eu -o pipefail

# The machine's side of the app's port, from .env (written by docker-env just
# before), or docker-compose.yml's own default. At localhost, not 127.0.0.1:
# with the real backend (MOCK=none), its login cookie is only sent between
# pages of the same site, and the browser counts the two as different sites
# (env.example). localhost reaches the same 127.0.0.1 the port is bound to.
port=$(grep -h '^APP_PORT=' .env 2>/dev/null | tail -1 | cut -d= -f2 || true)
url="http://localhost:${port:-5173}"

case "$(uname -s)" in
  Darwin) opener=open ;;
  *) opener=xdg-open ;;
esac

if ! command -v "$opener" >/dev/null || ! command -v curl >/dev/null; then
  echo "The app: $url"
  exit 0
fi

# Waits for the app to answer, checking once a second, up to 3 minutes for a
# slow machine's first start.
for _ in $(seq 180); do
  if curl -s -o /dev/null "$url"; then
    "$opener" "$url" >/dev/null 2>&1 || echo "The app: $url"
    exit 0
  fi
  sleep 1
done
echo "The app didn't answer at $url within 3 minutes; open it once it does."
