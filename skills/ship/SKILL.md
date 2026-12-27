---
name: ship
description: Ship workflow for a ready branch. Use when the user asks to ship, land, or prepare a PR/release. Runs checks, updates docs/changelog notes as needed, and produces a safe merge/PR checklist.
---

# Ship

Ship safely. Do not merge blind.

## Preconditions
- On the correct branch with intended changes only (`git status`, `git diff --stat`).
- Tests/checks relevant to the change pass; if not run, say so.

## Workflow
1. **Scope**: summarize what is shipping and what is not.
2. **Checks**: run real checks (tests/lint/build) when available. For rm_stack changes also run `./scripts/verify-repo.sh` and `./verify.sh` (or temp-profile install verify). Report results.
3. **QA evidence**: include QA/browser evidence for UI changes; for non-UI changes include command/test evidence.
4. **Docs**: update README/changelog/release notes only when the change affects users/operators.
5. **PR**: craft title/body with problem, change, tests, risks, rollback.
6. **Land**: prefer merge after required checks/review. Never force-push shared branches without explicit request.

## Output
```markdown
## Ship
### What ships
### Checks run (or not run)
### QA evidence
### Docs/release notes
### Risks / rollback
### PR/merge next action
```
If blocked, state the exact blocker.
