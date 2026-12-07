# CLAUDE.md

**Follow [`AGENTS.md`](AGENTS.md)**, the house contract for every assistant in
this repository, section 10 included. This page adds only the Claude-specific
notes.

## What this is

Deonto Flash: a French-language trainer for the thirty-minute oral exam on the
ethics and professional rules of the French bar. Plain HTML, CSS and ES modules
served by GitHub Pages (deployed by the `ci.yml` job `deploy pages`, site files
only). No build, no runtime dependency, nothing leaves the browser.

## Commands

```bash
python3 -m http.server 8080             # http://localhost:8080
npm test                                # node --test test/*.test.mjs, must be green
python3 -m http.server 8099 &
python3 scripts/qa-visuelle.py          # visual QA, writes captures/
python3 scripts/parcours-apprenant.py   # learner walkthrough, writes parcours/
```

## Claude-specific notes

- Read the file before you describe or change it.
- Never write a legal rule, threshold or deadline without its source text and
  article; never invent a reference.
- App copy and comments are French with typographic apostrophes; house files
  and commit messages are English.
- A new app file joins `COQUE` in `sw.js`.
