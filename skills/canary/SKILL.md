---
name: canary
description: Lightweight canary/monitoring check for a deployed URL or local app. Use when the user wants a quick health/smoke signal or regression watch.
---

# Canary

Small signal, fast.

## Steps
1. Define the critical path (URL, endpoint, command, or UI flow).
2. Run a minimal smoke check (curl, test command, or Playwright flow).
3. Record pass/fail, latency/status, and evidence.

## Output
```markdown
## Canary
### Target
### Check
### Result (pass/fail)
### Evidence
### Next action if failed
```
Do not claim healthy without a real check.
