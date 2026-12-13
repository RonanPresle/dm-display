# AGENTS.md

## Git policy

- pull-requests: required
- max-lines-per-pr: 400
- stacked-prs: `gh stack` against `main`, one layer per ticket (at most 400 lines each). A skill's integration branch becomes a stack; agents push layers with `gh stack submit`, and the user runs `gh stack merge`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `RonanPresle/dm-display` (use the `gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### UI design

UI work follows the GM Screen v2 design (claude.ai canvas). See `docs/agents/design.md` for the link and how to read it.

### Coding standards

Rules for writing and reviewing code: see `CODING_STANDARDS.md`.
