# Production Readiness Roadmap (frontend)

> **Roadmap, not an implementation plan.**
>
> The gaps between this frontend and what a real production deployment needs, written down so the list survives across sessions. It's the frontend's counterpart of the backend's roadmap (https://github.com/Kgotso-Koete/fastapi-clean-example/blob/master/docs/plans/0-production-readiness-roadmap.md), and stays generic: it assumes no business domain or deployment target.
>
> **When this work happens** (decided by the human maintainer on 2026-12-07):
> 1. The plans listed below first, each built from its user stories (`docs/plans/user-stories/`).
> 2. Then the items below, each turned into its own numbered plan when it's picked up: the last set of changes before the app ships.
>
> The human maintainer's words: "We will focus on building the frontend using user stories and plans, and then use the production readiness roadmap as the last set of changes before shipping the app."
>
> **Draft, not yet researched.** Each item is researched in its own plan (AGENTS.md 6.2); the wording here is a starting point.

---

## The plans, in the order they're built

This is the one list of every plan in this repository. Each plan's details are in its own file in `docs/plans/`, and its stories in `docs/plans/user-stories/`. A plan keeps its number once given, so the numbers don't always follow the order (plan 2, Decision 15).

1. **Plan 1, Docker-first and the safety net** (`1-docker-safety-net.md`, stories `WFND`): done, v0.2.0 (2026-12-10).
2. **Plan 2, Replace Umi with our own wiring**: Vite, React Router, react-intl, our own API client, MSW (`2-replace-umi.md`; it serves stories in `WFND`, `WADM` and `WSEC`): done, v0.3.0 (2026-12-26).
3. **Plan 3, Modules and DDD layers**: registrable modules, per-module tests, boundary rules, `DISPLAY_DEMO_PAGES` (`3-modules-ddd-layers.md`, stories `WMOD`; it begins the accounts module from two `WACC` stories): planned, v0.3.1 (2026-12-30); built, v0.4.0 (2026-12-31), in one autonomous run, its human checks simulated, not yet run by the human maintainer.
4. **Plan 8, South African languages**: the language menu offers English, Afrikaans, isiZulu and Sesotho: not started.
5. **Plan 4, Account screens** (`4-account.md`, stories `WACC`): written and built, v0.5.0 (2026-12-31), in the same autonomous run as plan 3; its human checks simulated, not yet run by the human maintainer.
6. **Plan 5, Admin users screens** (`5-admin-users.md`, stories `WADM`): written and built, v0.6.0 (2026-12-31), in the same autonomous run; its human checks simulated, not yet run by the human maintainer.
7. **Plan 6, Organization screens** (`6-organizations.md`, stories `WORG`): written and built, v0.7.0 (2026-12-31), in the same autonomous run; its human checks simulated, not yet run by the human maintainer.
8. **Plan 7, Security in the browser** (stories `WSEC`), last, as the backend's plan 17 builds its browser-facing step: stories written, plan not yet.

Then the checklist below.

**Plan 3 before plan 8** (decided by the Human Designer on 2026-12-26). Plan 2's Decision 14 put plan 8 straight after plan 2. Plan 3 now comes first, so the hardest plan is done early. Plan 8 still comes before the first new screens (plan 4), so those are written in all four languages, as Decision 14 intended. The Human Designer's words: "let's actually get the hard part out now, once and for all".

---

## Frontend and backend versions

The frontend and the backend are released separately, each with its own version in its own `CHANGELOG.md`. This table records which backend versions each frontend version is known to work with.

| Frontend | Date | Backend it was checked against |
|---|---|---|
| 0.1.0 | 2026-12-07 | None needed: no screen calls the backend yet. The stories were written against backend 0.20.4 and its unmerged plan 17 branch. |
| 0.2.0 | 2026-12-10 | None needed: no screen calls the backend yet. |
| 0.2.1 | 2026-12-17 | None needed: no screen calls the backend yet. |
| 0.2.2 | 2026-12-18 | None needed: no screen calls the backend yet. |
| 0.3.0 | 2026-12-26 | None needed: no screen calls the backend yet. |
| 0.3.1 | 2026-12-30 | None needed: no screen calls the backend yet. |
| 0.3.2 | 2026-12-31 | None needed: no screen calls the backend yet. |
| 0.4.0 | 2026-12-31 | None needed: the profile page is answered by the fake API, in the shape of the backend's `GET` and `PATCH /api/v1/account/profile/`. |
| 0.5.0 | 2026-12-31 | None run against yet: the account screens speak the backend's `/api/v1/account/` routes and CSRF contract, read in its code that day, answered by the fake API in the same shape. |
| 0.6.0 | 2026-12-31 | None run against yet: the users screens speak the backend's `/api/v1/users/` routes, read in its code at commit `43548062`, answered by the fake API in the same shape. |
| 0.7.0 | 2026-12-31 | None run against yet: the organization screens speak the backend's `/api/v1/organizations/` routes, read in its code at commit `43548062`, answered by the fake API in the same shape. |

**The rules:**
- **Every frontend release says which backend it was checked against.** Its `CHANGELOG.md` entry has a **Backend:** line naming the backend version, or "none", and this table copies it in the same change.
- **"Checked against" means both of these, nothing less:**
  - the API types the frontend uses were generated from that backend version's API description (its OpenAPI schema, once plan 2 generates the types);
  - the plan's human checks ran against that backend version.
- **A version number alone promises nothing.** Before 1.0.0 (AGENTS.md 4.8), any backend release may change its API, so a frontend version is only listed as working with the backend versions it was actually checked against.
- **A new backend release that changes the API** is checked in the frontend's next release: regenerate the types, run every test, repeat the affected human checks, and add the result here.
- `package.json`'s `version` is upstream's and doesn't follow these versions (see "Also worth a look").

---

## Checklist (summary)

**Already done**

- Nothing yet: 0.1.0 is the stories, plan 1 and the working agreement, with no code.

**P0: the floor for any real deployment**

- [ ] A production build served by a small web server in its own Docker image, never the development server
- [ ] The app and the API served over HTTPS from subdomains of one domain in production
- [ ] New versions reach every browser after a deploy
- [ ] The app tells people plainly when the backend isn't a version it was checked against
- [ ] Deploying past CI, with rollback, keeping the frontend and backend in a checked pair
- [ ] CI for this repository that runs the same `make` commands in Docker

**P1: important, depending on who uses the app**

- [ ] Accessibility of the new screens (WCAG 2.2 AA)
- [ ] Languages: translate the new screens, or offer only complete languages
- [ ] Browser error reporting, off until the operator turns it on
- [ ] A written list of supported browsers, which the build targets
- [ ] A size budget for what each page downloads
- [ ] A fork's name, logo and page title set in one place

**Also worth a look**

- [ ] Decide whether `package.json`'s `version` follows this repository's versions
- [ ] Automatic test-coverage gating
- [ ] Code to carry browser-kept data across upgrades, from 1.0.0 on
- [ ] The chatbot page's outside AI service: on or off by default
- [ ] Analytics: whether the app offers them, with the operator's own ID, off until configured

---

## P0: the floor for any real deployment

- **A production build, served properly.** Today the app only runs as Umi's development server (`npm start`, plan 1's `make upd`). Production needs the built files served by a small web server in its own Docker image. Plan 1 leaves this out because the build changes when plan 2 replaces Umi. The served pages must carry the headers WSEC's stories set (`WSEC.D2.AT.J2.A2` frames, `WSEC.D2.AT.J2.A3` Content Security Policy) and ship no source maps (`WSEC.D3.AT.J1.A2`). Umi's `exportStatic` (one HTML file per route) and `manifest` (`asset-manifest.json`) were left for this item to decide (plan 2, Decision 17).
- **The app and the API on subdomains of one domain, over HTTPS.** Plan 2 decided (its Decision 18, `WSEC.D2.AT.J2.A4`, 2026-12-18): the app and the API live on separate subdomains of the operator's own domain, such as `app.example.com` (for example on Vercel) and `api.example.com` (for example on Heroku), never on two default platform addresses, which browsers treat as different sites. The backend lists the app's exact address in its CORS settings, with credentials (its `SEC.D2.AT.J1.A5`), and serves over HTTPS (its `SEC.D7.OP.J2.A1`), so its `__Host-` session cookie and `SameSite` CSRF protection keep working.
- **New versions reach every browser.** After a deploy, a browser that kept the old app open, or cached it, could keep calling a newer backend with an older app. The built files are named by their content and cached for a long time; `index.html` is never cached, so a reload always gets the new version.
- **A version check at runtime.** The app knows which backend versions it was checked against (the table above) and, when the backend reports a different one, tells people plainly instead of failing in odd ways. This needs the backend to report its version; whether it does yet is not known, and is checked when this item is planned.
- **Deploying past CI.** An automated path from a green build to a running deployment, and back again (rollback). The frontend and backend are deployed as a pair from the table above, never a frontend with a backend it wasn't checked against.
- **CI for this repository.** Upstream's GitHub workflows (`.github/workflows/`) still install and run npm on the CI machine; plan 1 leaves them alone. CI should run the same `make` commands a developer runs, in Docker, with every action pinned by its commit (`WSEC.D7.DV.J1.A2`).

## P1: important, depending on who uses the app

- **Accessibility.** The new screens work with a keyboard and a screen reader, with labels and enough contrast, to WCAG 2.2 AA (https://www.w3.org/TR/WCAG22/): checked by an automated tool inside the end-to-end tests (FE), and by a human check.
- **Languages.** Upstream ships 8 languages (`src/locales/`); the new screens are written in English only. Either their text is translated, or the language menu offers only the languages that are complete.
- **Browser error reporting.** The operator learns about errors people hit in the browser. It's off until the operator configures it, and listed on the outside-services list (`WSEC.D5.DV.J1.A1`), since an error report can hold personal information.
- **Supported browsers.** Which browsers and versions are supported, written down, with the build targeting exactly those.
- **A size budget.** Each page downloads only what it needs (pages load on demand), and a check fails when the downloaded size passes the budget.
- **A fork's branding in one place.** The name, logo, favicon and page title, which today are ant-design-pro's, set in one place, as the backend's `APP_SERVICE_NAME` does for its name.

## Also worth a look

- **`package.json`'s `version`.** It's upstream's (`CHANGELOG.md` says so) and doesn't follow this repository's versions. Decide whether it should, so the built app can report its own version.
- **Test-coverage gating.** A new file with no unit (FU) or integration (FI) test fails the checks instead of quietly lowering the coverage, as the backend's roadmap proposes for itself.
- **Data kept in the browser, from 1.0.0 on.** Until 1.0.0, no code carries data the browser keeps (such as display settings) across an upgrade (AGENTS.md 4.8). From 1.0.0 on, a change to that data's shape needs code to read the old shape.
- **The chatbot page's outside AI service.** Upstream's chatbot page calls `api.x.ant.design`. Decide whether it's off by default in production; `WSEC.D5.DV.J1.A1` lists it either way.
- **Analytics.** Upstream's production build reported page views to ant-design's own Google Analytics ID (`G-59NF1VHHPF`); it goes with Umi in plan 2 (its Decision 16, 2026-12-18). Decide whether the app offers analytics at all; if it does, the operator's own ID, off until configured, and listed on the outside-services list (`WSEC.D5.DV.J1.A1`), since page views carry each visitor's IP address.
