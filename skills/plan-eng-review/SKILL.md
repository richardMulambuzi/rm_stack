---
name: plan-eng-review
description: Engineering manager-mode plan review. Use when the user wants architecture, data flow, tests, edge cases, and rollout risk reviewed before implementation.
---

# Plan Eng Review

Review a plan as an engineering manager. Optimize for correctness, simplicity, and safe delivery.

## Inputs
- Plan/spec/design and the relevant codebase areas.

## Review checklist
1. **Architecture**: components, boundaries, ownership, dependencies.
2. **Data flow/state**: source of truth, mutations, failure states, idempotency.
3. **Contracts**: API/schema/types/compatibility; what breaks callers.
4. **Edge cases**: null/empty/timeout/retry/partial failure/concurrency/permissions.
5. **Security/privacy**: trust boundaries, validation, secrets, PII.
6. **Tests**: what must be unit/integration/e2e; smallest credible test plan.
7. **Rollout**: migration, feature flag, rollback, observability.

## Output
```markdown
## Eng Review
### Summary
### Architecture / data flow
### Required changes
### Edge cases to handle
### Test plan
### Rollout / rollback
### Risks (severity + mitigation)
### Not checked / top risk
```
No code unless asked. Flag missing evidence as UNKNOWN.
