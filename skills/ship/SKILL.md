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
2. **Checks**: run the project's real checks (tests/lint/build) when available. Report results.
3. **Docs**: update README/changelog/release notes only when the change affects users/operators.
4. **PR**: craft title/body with problem, change, tests, risks, rollback.
5. **Land**: prefer merge after required checks/review. Never force-push shared branches without explicit request.

## Output
```markdown
## Ship
### What ships
### Checks run (or not run)
### Docs/release notes
### Risks / rollback
### PR/merge next action
```
If blocked, state the exact blocker.
