#!/usr/bin/env bash
# SessionStart hook: warn when local main lags origin/main, so a session
# does not read stale AGENTS.md/docs or branch work from old code.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
timeout 15 git fetch -q origin main 2>/dev/null || exit 0
behind=$(git rev-list --count main..origin/main 2>/dev/null) || exit 0
[ "$behind" -gt 0 ] || exit 0
msg="Local main is $behind commits behind origin/main: files read from this checkout (AGENTS.md, docs, code) may be stale. Branch new work from origin/main, and fast-forward main with 'git pull --ff-only' when its checkout is clean."
jq -n --arg m "$msg" '{systemMessage: $m, hookSpecificOutput: {hookEventName: "SessionStart", additionalContext: $m}}'
