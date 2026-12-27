---
name: retro
description: Engineering retrospective. Use when the user asks for /retro, weekly retro, or "what did we ship/learn". Summarizes shipped work, incidents, lessons, and next improvements from git/history.
---

# Retro

Evidence-based retro. No blame.

## Gather
- `git log --since=...` / PRs/issues if available.
- Note wins, misses, incidents, reverts, flaky tests, slowdowns.

## Output
```markdown
## Retro (window)
### Shipped
### Metrics (only if evidence)
### What went well
### What broke / slowed us down
### Lessons
### Next improvements (owners + smallest action)
### Not checked
```
Use concrete commits/PRs/files as evidence.
