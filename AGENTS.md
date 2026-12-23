# AGENTS.md

The house contract for every AI assistant working in this repository: Cursor,
Claude Code, Copilot, Codex, and whatever replaces them next.

This file is the single contract. `CLAUDE.md` is a pointer to it, not a second
opinion. When they disagree with this file, this
file wins; fix the pointer.

Humans: the same rules apply to you. [`CONTRIBUTING.md`](CONTRIBUTING.md) covers
content and interface contributions only (sources, tests, visual checks).

**Multi-branch repositories.** In a repository with several deploy branches
(`dev`, `preprod`, `prod`, where a push deploys), `main` in this file means
every deploy branch, kept at one SHA.

## 1. Start from the remote tip, never from what is on disk

Several people and several assistants share these repositories, and a cloned
working copy is stale the moment it is made.

```bash
git fetch origin main
git log --oneline origin/main -5
```

Read `origin/main`, branch from `origin/main`, and diff against `origin/main`.
If a file you were told about is missing from the checkout, the checkout is
behind: fetch before you conclude the file does not exist.

Before you write anything, check whether someone else already has uncommitted
work in the tree. `git status` costs nothing and prevents the worst class of
collision.

## 2. Direct to `main` for the owner, pull requests for everyone else

- **The owner pushes directly to `main`.** That is the norm in house
  repositories, and the ruleset example allows it: the repository admin role is
  a bypass actor. An assistant working for the owner commits atomically on
  `main` and hands the owner the push; it does not push on its own initiative.
- **Everyone else uses a branch and a pull request**: contributors other than
  the owner, and anyone at all when a ruleset without that bypass protects
  `main`. Branch off `main` and name the branch for the change: `feat/<slug>`,
  `fix/<slug>`, `docs/<slug>`, `chore/<slug>`. One pull request per concern; a
  diff nobody can hold in their head gets approved on trust, and trust is not
  review.
- Never force-push `main`, and never force-push a branch that someone else may
  have pulled.
- Do not merge your own pull request, do not enable auto-merge, and do not
  dismiss a review. A human decides when something lands.

## 3. Respect CODEOWNERS

`.github/CODEOWNERS` says who reviews what. Changing a file under `/.github/`,
`SECURITY.md`, `LICENSE`, `.github/gitleaks.toml`, or `.pre-commit-config.yaml`
changes the rules everyone else works under, so those paths are reviewed
separately and deliberately.

Never edit `CODEOWNERS` to route a review around its owner, and never weaken a
ruleset, a required check, or a secret-scanning gate to make a pull request
mergeable. If a gate blocks the change, the gate has found something.

## 4. No secrets, ever

- No credentials, tokens, private keys, AWS access keys, connection strings, or
  customer identifiers in the tree, in a workflow file, in an issue, or in a
  commit message.
- `gitleaks` is a hard gate. A finding is the bug: fix the change, never relax
  the config to land it.
- Secrets live in AWS Secrets Manager or SSM Parameter Store and are referenced
  by name. Workflows read them through `secrets.*` only.
- If a secret does reach a commit, stop and report it: see
  [`SECURITY.md`](SECURITY.md). Deleting it in a later commit does not remove it
  from history.

Example and placeholder values must be unmistakably fake. `EXAMPLE-NOT-A-REAL-SECRET`
is a placeholder; a plausible-looking key is a liability even when it is invalid.

## 5. Point at doctrine, do not clone it

House doctrine, platform runbooks, and the production CI estate live in the
repositories that own them. Link to them.

- Do not copy a production platform's workflow estate into this repository. It
  is sized for a production platform and bills runner minutes for nothing here.
- Do not copy customer trees, customer configuration, or customer names into
  this repository or into anything generated from it.
- Do not vendor another repository's documentation here so it can drift. A link
  that is occasionally stale beats a copy that is silently wrong.

## 6. Write in English

Every file, comment, commit message, pull request description, issue, and wiki
page in this repository is written in English, regardless of the language of the
conversation that produced it. The owner reads and reviews these repositories
in English, and a mixed-language tree is unreviewable.

Write plainly. Explain _why_ where the diff cannot. Skip the marketing voice.

## 7. Commits

- Conventional commits: `feat(scope):`, `fix(scope):`, `docs(scope):`,
  `chore(scope):`, `ci(scope):`.
- Atomic, split by concern. One commit per concern.
- **No `Co-Authored-By` trailers and no assistant attribution.** Not in the
  commit message, not in the pull request body, not in a file header. The author
  of record is the human who owns the change.
- Never amend or force-push a commit that is already on `main`.

This one is enforced, not requested. The `attribution guard` job reads every
commit in the pull request, plus its title and body, and fails on an author or
committer address that is not in `.github/attribution-allow.txt`, on an author
or committer **name** that reads as a tool even when the address is fine, on a
`Co-authored-by:` trailer naming anybody else, and on an assistant footer: a
"Generated with …" line, an agent run link, the body markers a tool wraps a
description in. Commit as the human who owns the change, with that human's
name as well as their address, write the title and the description yourself,
and do not touch the allow-list to get a green check: adding the identity you
are running as, or deleting the file, is the one thing the rule exists to stop.

## 8. Before you open the pull request

```bash
pre-commit run --all-files
```

Then describe the change honestly in the pull request: what changed, how you
verified it, and what you did not verify.

## 9. Scope discipline

Do what was asked. Do not reformat files you were not asked to touch, do not
rename things in passing, do not add a dependency to save three lines, and do
not add a workflow that a job in `ci.yml` could have done.

If the task turns out to need something outside its scope, say so and stop:
an unexpected change is worse than an unfinished one.

## 10. This repository's own rules

Deonto Flash is a public, static GitHub Pages trainer for the oral ethics exam
of the French bar. [`CONTRIBUTING.md`](CONTRIBUTING.md) and
[`SECURITY.md`](SECURITY.md) hold its own rules; in short:

- **Nothing leaves the browser.** No account, server, analytics, cookie or CDN
  at runtime; fonts are self-hosted in `fonts/`; the Content-Security-Policy in
  `index.html` stays `default-src 'self'`. Progress lives in `localStorage`.
- **No runtime dependency and no build step.** `package.json` only names the
  test and serve scripts.
- **Content is law, so every card carries its source.** Topics live in
  `js/data/`, one file per block of the official programme, each with the same
  shape (`sources`, `principes`, `accroche`, `plan`, `cles`, `cartes`, `qcm`,
  `jury`, `cas`, and an optional second case `cas2`). A correction needs the applicable text and its article; the
  test suite refuses an incomplete topic, a card without a source or a drift
  from the official programme.
- **No `innerHTML` on data that is not in this repository.**
- **Pages deploys from `ci.yml`, job `deploy pages`** (after `ci-gate`, on a
  push to `main`; only the paths in its `SITE` list are published, so the
  house files stay off the live site; a new top-level site file joins `SITE`).
  A new app file joins the `COQUE` list in `sw.js`; a version bump moves
  `APP_VERSION` in `js/version.js`, `version.json` and `CACHE` in `sw.js`
  together. `test/surface-site.test.mjs` fails on any drift between `SITE`,
  `COQUE` and the three versions.
- **Every `uses:` is pinned to a full commit SHA**, its tag in a trailing
  comment; the `pinned` job in `ci.yml` fails otherwise.
- **Language exception to section 6.** The app, its content, `README.md`,
  `CONTRIBUTING.md`, `SECURITY.md`, `wiki/` and code comments are French by
  design, with typographic apostrophes in visible text. The house files
  (`AGENTS.md`, `CLAUDE.md`, `.github/`) and commit messages stay English.
- `npm test` green before "done"; an interface change also runs
  `scripts/qa-visuelle.py` against a local server and someone looks at the
  captures.

## Repository map

| Path                    | What it is                                                       |
| ----------------------- | ---------------------------------------------------------------- |
| `index.html`            | The single page and its Content-Security-Policy                  |
| `js/data/`              | The programme: one file per block, every card sourced            |
| `js/mode-*.js`          | The modes: cards, oral simulator, exercises                      |
| `js/fsrs.js`            | The FSRS-6 spaced-repetition scheduler                           |
| `js/store.js`           | Progress in `localStorage`                                       |
| `js/ui.js`              | Rendering helpers and the mark                                   |
| `sw.js`                 | Service worker, precaches the `COQUE` shell                      |
| `css/`, `fonts/`        | Styles and the self-hosted woff2 fonts (OFL)                     |
| `assets/`               | Icons, social card, README screenshots                           |
| `test/`                 | `node --test` suites, run by `npm test`                          |
| `scripts/`              | Playwright visual QA, learner walkthrough, icon generator, the attribution guard with its tests, and `wiki-sync.sh` (run by the wiki workflow only) |
| `wiki/`                 | Source of the GitHub wiki. Edit here, never in the GitHub wiki UI: the `wiki` workflow publishes it (`scripts/wiki-sync.sh`) on every push to `main` that touches `wiki/`, the script or the workflow, while the repository variable `WIKI_SYNC` is `true`; nobody pushes the wiki by hand |
| `.github/workflows/`    | `ci.yml` (the gate and Pages), `attribution-guard.yml` and `wiki.yml` (wiki publish) |
