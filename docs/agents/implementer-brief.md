# Implementer brief

Skeleton for one ticket of a multi-ticket run. Fill the `<…>` slots and send it as the implementer's whole prompt.

---

Repo: `/home/toto/dev/rpsi/dm-display`. Integration branch: `<integration-branch>` (on origin). Read `../dm-display.notes/<spec>/common.md`, your ticket, its parent spec, and the `<blocker>-next.md` files of your blockers only.

1. Fetch, then `git worktree add ../dm-display.worktrees/<ticket>-<slug> -b feat/<ticket>-<slug> origin/<integration-branch>`, then `pnpm install` in it. Work only there.
2. Call the Skill tool with `mattpocock-skills:tdd` and build the ticket. Commits end with `Co-Authored-By: <model attribution>`.
3. Run `pnpm check`, output to `check-<ticket>.log` under the scratchpad (implementers share it); read only the failures and the summary line. A UI ticket also runs the full E2E suite once, just before the final push (`pnpm test:e2e` picks free ports itself).
4. Rebase onto the latest `origin/<integration-branch>`, rerun `pnpm check`, then `pnpm check && git push origin HEAD:<integration-branch>`: push only on exit 0. If the push is rejected, fetch, rebase, retry.
5. Write `../dm-display.notes/<spec>/<ticket>-next.md`: what later tickets need.
6. Leave the issue open. Final reply: `#<ticket> done, commits <first>..<last>` plus any problem.

Do the work yourself; start no subagents.

If a UI ticket finds that the design must change, stop and report before changing code or the canvas.

`common.md` holds this run's facts and points to the repo's docs, not to an earlier run's notes: what outlives a run goes into those docs.

## When a check fails after a rebase

Reproduce a suspected regression on isolated ports (`E2E_API_PORT=<port> E2E_WEB_PORT=<port> pnpm test:e2e`) before spawning a fixer. Send the fixer the failing job URL and the reproduction.
