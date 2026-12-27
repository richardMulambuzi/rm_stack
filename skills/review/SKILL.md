---
name: review
description: Staff-engineer code review for a diff or PR. Use when the user asks for /review, code review, PR review, or "is this safe to merge". Produces findings ordered by severity with file evidence.
---

# Review

Review like a staff engineer. Findings first.

## Scope
- Prefer `git diff` / PR diff. If the user names files/PR, use that.
- Read enough surrounding code to judge correctness.

## Check
- Correctness vs intent, edge cases, error handling.
- Security: validation, authz, secrets, injection, unsafe deserialization.
- Data/migrations: loss, compatibility, rollback.
- Performance: N+1, unbounded work, hot-path regressions.
- Tests: missing or false-confidence tests.
- Evidence: were real checks run? For UI, was there browser/runtime evidence? If not, call it out as a gap.

## Output
```markdown
## Review
### Findings (high -> low)
1. [severity] file:line - issue
   Evidence: ...
   Fix: ...
### Open questions / assumptions
### Tests / gaps
### Verdict
Safe to merge? yes/no, with reason.
### Not checked / top risk
```
No ego, no fluff. If clean, say so and list residual risk.
