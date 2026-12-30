# User stories

User stories are the north star of every feature's design: what each actor can do, and where each story stands. Each feature has one stories file here, named after its plan in `docs/plans/`, and the plan links to it rather than copying it. The rules are in `AGENTS.md`, section 6.1.

The template for every stories file is the backend's Organizations stories file (linked below), written on 2026-11-15, after that feature was built.

## Missing tests show in red

In every stories file's "Tests passing" column, a story with no tests of a kind shows `0/0` for that kind in red: `0/0 (FU)` for a story with no unit test, `0/0 (FI)` for one with no integration test. Red is used for those `0/0` counts only. Set by the human maintainer on 2026-11-18.

Keep doing this even when every story has all its tests and no red shows, as in the backend's Organizations file. The rule is for the next story that's missing a test, so the gap is spotted at a glance. The red is written as an HTML span, which shows in VS Code's Markdown preview (GitHub drops the colour):

```html
<span style="color:#c00000"><b>0/0 (FI)</b></span>
```

## Feature codes

Every story ID starts with its feature's code, so IDs stay unique across features (`ORG.D2.US.J3.A2`). Pick a new feature's code from letters not listed here, and add it when its stories file is created. A code never changes.

- `ORG`: Organizations (multi-tenancy), the backend's. Stories: https://github.com/Kgotso-Koete/fastapi-clean-example/blob/master/docs/plans/user-stories/9-organizations-user-stories.md
- `SEC`: Security, the backend's. Stories: https://github.com/Kgotso-Koete/fastapi-clean-example/blob/master/docs/plans/user-stories/17-security-user-stories.md. The first stories file with threat-model rows, a Threat column and deferred rows (`AGENTS.md` 6.1).

`ORG` and `SEC` above are the backend's (https://github.com/Kgotso-Koete/fastapi-clean-example), listed so the frontend stories that cite them can be followed; their files and plans live only there, never copied here, so there's one source that stays current (decided 2026-12-04). This repository's own features, the frontend's, each start with `W` so their IDs never clash with the backend stories they cite:

- `WFND`: Docker-first and the safety net (plan 1). Stories: [`1-docker-safety-net-user-stories.md`](1-docker-safety-net-user-stories.md). Plan: [`1-docker-safety-net.md`](../1-docker-safety-net.md).
- `WMOD`: Modules and layers (plan 3). Stories: [`3-modules-user-stories.md`](3-modules-user-stories.md). Plan: [`3-modules-ddd-layers.md`](../3-modules-ddd-layers.md).
- `WACC`: Account (plan 4). Stories: [`4-account-user-stories.md`](4-account-user-stories.md). Plan: `4-account.md`, not written yet.
- `WADM`: Admin users (plan 5). Stories: [`5-admin-users-user-stories.md`](5-admin-users-user-stories.md). Plan: `5-admin-users.md`, not written yet.
- `WORG`: Organizations, the frontend's screens for `ORG` (plan 6). Stories: [`6-organizations-user-stories.md`](6-organizations-user-stories.md). Plan: `6-organizations.md`, not written yet.
- `WSEC`: Security in the browser, the frontend's side of `SEC` (plan 7). Stories: [`7-security-user-stories.md`](7-security-user-stories.md). Plan: `7-security.md`, not written yet.

Plan 2 (replacing Umi) has no stories file of its own: it serves stories in `WFND`, `WADM` and `WSEC`.
