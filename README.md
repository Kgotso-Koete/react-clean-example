# react-clean-example

This fork of https://github.com/ant-design/ant-design-pro is becoming the frontend for https://github.com/Kgotso-Koete/fastapi-clean-example. Its working agreement is `AGENTS.md`, its plans and user stories are in `docs/plans/`, and its releases are in `CHANGELOG.md`. Upstream's README follows below this section, unchanged.

## Running with Docker

Everything runs in Docker through `make`: the app, every check and every test. Your machine needs only Docker, make, git and the pre-commit tool (https://pre-commit.com/#install), never Node or npm. The Docker image pins Node and every dependency; the first build takes a few minutes. See the `Makefile` for every command, each explained.

Start the app in the background, with the fake API, at http://127.0.0.1:5173 (log in with `admin` or `user`, password `ant.design`); it opens in your default browser once it answers (`make up` does the same, in the foreground):
```shell
make upd
```

See whether it's running, follow its logs (Ctrl-C stops following), and stop it:
```shell
make ps
```
```shell
make logs
```
```shell
make down
```

Every linter, the boundary rules (which part of `src/` may import which, `.dependency-cruiser.cjs`) and every unit test (FU), never an integration test (FI), in about a minute; the pre-commit hook runs it:
```shell
make check
```

Every test: unit, architecture and integration (Vitest), then end-to-end (Playwright), in a throwaway stack of its own, in about 11 minutes; your `make upd` app keeps running. The pre-push hook runs it:
```shell
make test-docker
```

One unit or integration test file, in seconds:
```shell
make test-file path=src/base/app.test.tsx
```

One unit's unit tests (FU), then its integration tests (FI): `base` (upstream's code), `shared`, `main`, or a module's folder name in `src/modules/`:
```shell
make test-unit unit=accounts
```
```shell
make test-integration unit=accounts
```

**Where things live** (plan 3, `docs/plans/3-modules-ddd-layers.md`): `src/base/` is upstream's ant-design-pro, kept as it was; `src/shared/` our technical code (the API client, the languages, the fake API's engine); `src/modules/<name>/` one feature each, with the layers `domain`, `use-cases`, `infra`, `presentation` and `main`; `src/main/` puts the app together, and [src/main/modules.ts](src/main/modules.ts) is the one list of modules. `DISPLAY_DEMO_PAGES=false` in `env.example` (or `.secrets`) hides upstream's demo pages after `make upd`. `MOCK=none`, `API_URL`, `API_PROXY_TARGET` and `BACKEND_NETWORK` in `.secrets` switch the app from the fake API to the backend running in Docker on this machine, through the dev server's proxy, opened at http://localhost:5173 (`env.example` gives the four lines); a deployment sets `API_URL` in its own settings.

One end-to-end test file, in the throwaway stack, in about a minute:
```shell
make test-docker-file path=e2e/login.spec.ts
```

Check that files are formatted as Biome formats them (changes nothing), then fix them (changes the files):
```shell
make format-check path=src/base/app.tsx
```
```shell
make format path=src/base/app.tsx
```

At the end of every end-to-end run, a reporter prints how many end-to-end tests (FE) each user story has, and how many passed, such as `WFND.D4.DV.J4.A1: 29/29 (FE)`, and lists any end-to-end test that names no story. Every Vitest run does the same for unit (FU) and integration (FI) tests, such as `WACC.D2.US.J2.A2: 19/19 (FU), 9/9 (FI)`.

**VS Code:** "Reopen in Container" (the Dev Containers extension) opens the project inside the app's own container, so TypeScript help works with no Node on your machine; it joins the `make upd` app if it's running, and closing VS Code leaves it running.

## How to Commit

The git hooks (`.pre-commit-config.yaml`) run in Docker through `make`. Install them once, from the repository's root:
```shell
pre-commit install
```
If it answers `Cowardly refusing to install hooks with core.hooksPath set`, an earlier `npm install` let upstream's husky take over git's hooks. Remove that setting from this repository, then run `pre-commit install` again:
```shell
git config --unset-all core.hooksPath
```

**The hooks:**
- `code-check` (before each commit): `make check`.
- `format-check` (before each commit): the staged code files are formatted as Biome formats them; `make format path=...` fixes any it names.
- basic file checks (before each commit): trailing whitespace, line endings, the last line, merge-conflict markers, private keys, large files, valid JSON and YAML.
- `no-commit-to-branch` (before each commit): no commit straight on `master`, `main`, `develop` or `dev`.
- `commitlint` (on the commit message): Conventional Commits, such as `feat(scope): brief description`.
- `test-docker` (before each push): `make test-docker`.

**On GitHub:** every push and pull request runs `build-and-test` (`.github/workflows/build-and-test.yml`: `make check`, then `make test-docker`). `master`'s ruleset requires it to pass before a pull request can merge, refuses direct pushes, force pushes and deleting `master`, allows squash merges only, and lets no one bypass it.

### Commit Protocol

The backend's (https://github.com/Kgotso-Koete/fastapi-clean-example), with this repository's times.

**1. Create a feature branch**
```shell
git checkout -b feature/<short-description>
```

**2. Stage and commit your changes using Conventional Commits (https://www.conventionalcommits.org/)**
```shell
git add .
git commit -m "feat(scope): brief description (vX.Y.Z)"
```

Common prefixes: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`

**3. Push the branch**
The pre-push hook runs every test (`make test-docker`, about 10 minutes) before anything is sent. `-u` links the local branch to its GitHub copy, so `gh pr create` finds it.
```shell
git push -u origin feature/<short-description>
```

**4. Create a Pull Request**
```shell
gh pr create --title "feat(scope): brief description" --body "Detailed explanation of changes."
```

**5. Wait for the CI checks to pass**
Watch the PR's GitHub Actions checks until they finish; `build-and-test` (about 10 minutes) must pass, or GitHub refuses the merge. Upstream's own checks run too; they aren't required, but nothing merges while any check is red. The PR number is the number at the end of the URL `gh pr create` prints.
```shell
gh pr checks <PR number> --watch
```

**6. Merge and delete the branch**
```shell
gh pr merge --squash --delete-branch
```

## Production readiness checklist

This mirrors `docs/plans/0-production-readiness-roadmap.md`, which also records which backend version each frontend version was checked against. It's the last set of changes before the app ships, after the plans it lists.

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

<h1 align="center">Ant Design Pro</h1>

<div align="center">

An out-of-box UI solution for enterprise applications as a React boilerplate.

[![CI](https://github.com/ant-design/ant-design-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/ant-design/ant-design-pro/actions/workflows/ci.yml)
[![GitHub release](https://img.shields.io/github/v/release/ant-design/ant-design-pro.svg)](https://github.com/ant-design/ant-design-pro/releases)
[![Build With Utoo](https://img.shields.io/badge/build%20with-utoo-028fe4.svg)](https://utoo.land)
[![Build With Umi](https://img.shields.io/badge/build%20with-umi-028fe4.svg)](https://umijs.org/)
[![Checked with Biome](https://img.shields.io/badge/Checked_with-Biome-60a5fa?style=flat&logo=biome)](https://biomejs.dev)
[![Ant Design](https://badgen.net/badge/icon/Ant%20Design?icon=https://gw.alipayobjects.com/zos/antfincdn/Pp4WPgVDB3/KDpgvguMpGfqaHPjicRK.svg&label)](https://ant.design/)

Language: English | [简体中文](./README.zh-CN.md)

<img width="1718" height="1191" alt="light theme preview" src="https://github.com/user-attachments/assets/74ad0b4a-e086-4955-8edd-9f2cff31aee8" />
<img width="1718" height="1191" alt="dark theme preview" src="https://github.com/user-attachments/assets/d4bcb7c1-42c7-4c0f-b130-1193a931f9f7" />

</div>

- Preview: https://preview.pro.ant.design
- Documentation: [docs/cheatsheet.en-US.md](./docs/cheatsheet.en-US.md)
- ChangeLog: https://github.com/ant-design/ant-design-pro/releases
- FAQ: [docs/cheatsheet.en-US.md#faq](./docs/cheatsheet.en-US.md#faq)
- **v6 Released!** — [What's new in v6](https://github.com/ant-design/ant-design-pro/releases/tag/v6.0.0)

## Features

- :bulb: **TypeScript**: A language for application-scale JavaScript
- :scroll: **Blocks**: Build page with block template
- :gem: **Neat Design**: Built on [Ant Design 6](https://ant.design/) specification
- :triangular_ruler: **Common Templates**: Typical templates for enterprise applications
- :rocket: **State of The Art Development**: Newest development stack of React 19/[Umi Max 4](https://umijs.org/)/[antd 6](https://ant.design/)/[utoopack](https://utoo.land)
- :iphone: **Responsive**: Designed for variable screen sizes
- :art: **Theming**: Customizable theme with [Tailwind CSS v4](https://tailwindcss.com/) + [antd-style](https://github.com/ant-design/antd-style)
- :globe_with_meridians: **International**: Built-in i18n solution
- :gear: **Best Practices**: Solid workflow to make your code healthy
- :1234: **Mock development**: Easy to use mock development solution
- :robot: **AI Assistant**: Built-in AI chatbot page powered by [Ant Design X](https://x.ant.design/)
- :white_check_mark: **UI Test**: Fly safely with unit and e2e tests

## Templates

```
- Welcome
- Dashboard
  - Analysis
  - Monitor
  - Workplace
- Form
  - Basic Form
  - Step Form
  - Advanced Form
- List
  - Search List (Articles/Projects/Applications)
  - Table List
  - Basic List
  - Card List
- Profile
  - Basic Profile
  - Advanced Profile
- Result
  - Success
  - Fail
- Exception
  - 403
  - 404
  - 500
- Account
  - Account Center
  - Account Settings
- AI Assistant
- User
  - Login
  - Register
  - Register Result
```

## Usage

### Get Started

Clone or download this repository to your local machine:

```bash
git clone --depth=1 https://github.com/ant-design/ant-design-pro.git myapp
cd myapp
```

### Installation

```bash
npm install
```

### Development

```bash
# Start development server (full version by default)
npm start
```

### Simplify to Simple Version

This project includes all blocks by default. If you need a minimal version, run:

```bash
npm run simple
```

This will:
- Remove extra page directories (dashboard, form, list/*, profile, result, exception, account, etc.)
- Remove extra mock files
- Replace routes with simple version
- Remove extra dependencies from package.json

**Note**: This operation is irreversible and will permanently delete files.

### Build

```bash
npm run build
```

## AI Skills (Claude Code)

This project ships with two built-in [Claude Code Skills](https://docs.anthropic.com/en/docs/claude-code/skills) in `.claude/skills/`:

| Skill | Trigger | Description |
|---|---|---|
| `/pro-upgrade` | "upgrade pro", "update to latest" | Auto-upgrade to the latest Ant Design Pro version. Diffs the latest template, merges framework changes while preserving your business code. |
| `/antd` | antd-related code or questions | Query antd component APIs, props, tokens, demos; lint for deprecated usage; migrate between versions — all via `@ant-design/cli`. |

**Usage in Claude Code:**

```bash
# Upgrade the project to latest Pro version
/pro-upgrade

# Query antd component info, debug issues, run lint, etc.
/antd
```

> 💡 If your project was cloned from this repo, these skills are already included — no installation needed. To get the latest skill definitions, pull the updates from the template or run `npx skills add ant-design/ant-design-pro` to refresh them.

## Browsers support

Modern browsers.

| [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/edge/edge_48x48.png" alt="Edge" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Edge | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png" alt="Firefox" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Firefox | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png" alt="Chrome" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Chrome | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/safari/safari_48x48.png" alt="Safari" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Safari |
| --- | --- | --- | --- |
| Edge | last 2 versions | last 2 versions | last 2 versions |

## Contributing

Any type of contribution is welcome, here are some examples of how you may contribute to this project:

- Use Ant Design Pro in your daily work.
- Submit [issues](http://github.com/ant-design/ant-design-pro/issues) to report bugs or ask questions.
- Propose [pull requests](http://github.com/ant-design/ant-design-pro/pulls) to improve our code.

<a href="https://openomy.app/github/ant-design/ant-design-pro" target="_blank" style="display: block; width: 100%;" align="center">
  <img src="https://openomy.app/svg?repo=ant-design/ant-design-pro&chart=bubble&latestMonth=3" target="_blank" alt="Contribution Leaderboard" style="display: block; width: 100%;" />
</a>
