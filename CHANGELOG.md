# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

This repository is a fork of https://github.com/ant-design/ant-design-pro, at its commit `c70e0d89`; upstream's own history is in its releases (https://github.com/ant-design/ant-design-pro/releases). Entries here start at the fork. `package.json`'s `version` is upstream's and doesn't track these versions.

## [0.1.0] - 2026-12-07: The working agreement, plan 1 and the frontend's user stories

No code changes: the rules, the stories and the first plan, committed before any code as `AGENTS.md` 1.4 requires.

**Backend:** none needed yet, as no screen calls it. The stories were written against https://github.com/Kgotso-Koete/fastapi-clean-example 0.20.4 and its unmerged plan 17 branch.

### Added

- **`AGENTS.md`:** the working agreement between the human maintainer and AI agents, adapted from the backend's (https://github.com/Kgotso-Koete/fastapi-clean-example): the same rules, with this repository's tools and examples. Upstream's notes (formerly `CLAUDE.md`) are kept unchanged in its last section. Five new rules: in 3.1, upstream's pages and components are kept, never deleted, because this repository is also a component library; in 6.1, every mention of a test names its kind (unit, integration or end-to-end), because ambiguity about testing makes complexity harder to manage; in 6.1, a story waiting for the backend is greyed out and marked "⏳ Waits for the backend", written in full, so it's never mistaken for one we chose to put off; and in 6.1, a backend security story other than logging in and roles has its frontend story in `WSEC` only, never in a feature's stories file, because security work creates friction while features are built; and in 6.1, a frontend stories file that mirrors a backend one uses the backend's domain numbers, so a domain number means the same area in both repositories.
- **`HUMANS.md` and `humans.svg`:** copies of the backend's, which are the originals.
- **`docs/plans/1-docker-safety-net.md`:** plan 1, Docker-first (the app, checks and tests in containers through make, a Dev Container, git hooks by the pre-commit tool) and an end-to-end safety net pinning every upstream page before plan 2 replaces Umi.
- **`docs/plans/0-production-readiness-roadmap.md`:** the frontend's production-readiness roadmap, the last set of changes before the app ships, after plans 1 to 7. It also records which backend version each frontend version was checked against, and every release's entry here now has a **Backend:** line.
- **`docs/plans/user-stories/`:** the stories files for plan 1 (`WFND`), the account screens (`WACC`), the admin users screens (`WADM`), the organization screens (`WORG`, adapted from the backend's `ORG`) and security in the browser (`WSEC`, adapted from the backend's `SEC`, with its threat model). The platform and organization roles each get one role model in the app that matches the backend's (`WADM.D4`, `WORG.D4`), kept apart as the backend keeps them, with the attacker's side in `WSEC.D6`. `WSEC` follows every browser-facing part of the backend's `SEC`, domain for domain (its POPIA domain threat for threat, `WSEC.D5`), and adds the frontend's own supply chain (`WSEC.D7`); `WORG` follows `ORG` the same way, with a `WORG.D4` that has no screen because the app never calls the public API. Before this first commit, and as exceptions to "an ID never changes" granted by the human maintainer because none had been committed: two stories first drafted in `WADM`, an admin turning off a lost second factor and the admin record, moved to `WSEC` as `WSEC.D4.US.J4.A1` and `WSEC.D6.US.J1.A1`; and `WSEC`'s and `WORG`'s domains were renumbered to match the backend's. Also a README listing every feature code, the backend's `ORG` and `SEC` linked by URL rather than copied, so there's one source.

### Changed

- **`CLAUDE.md` removed, `AGENTS.md` now the real file:** upstream had `AGENTS.md` as a link to `CLAUDE.md`. Claude Code reads `AGENTS.md` itself when no `CLAUDE.md` exists (https://code.claude.com/docs/en/memory).
- **`README.md`** (a touch to an upstream file, additive): a short section about this fork above upstream's text, which stays unchanged, with the production readiness checklist mirroring the roadmap (`AGENTS.md` 6.3).
- **`.gitignore`:** ignores `logs/` (command output the human maintainer reads) and `ai_research/` (downloaded reference repositories).
