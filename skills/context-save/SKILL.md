---
name: context-save
description: Save current task context for later continuation. Use before switching tasks or when context is getting large. Integrates with task-management/memory-fabric when present.
---

# Context Save

Persist the minimum needed to resume.

## Save
- objective
- files changed / relevant files
- decisions
- checks run and results
- blockers/risks
- exact next action

Prefer `task-management` handoff/state or memory-fabric if available; otherwise write `docs/context/<date>-<slug>.md`.
