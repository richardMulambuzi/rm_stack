---
name: autoplan
description: Run a lightweight CEO + Eng (+ Design when UI) plan review and merge into one execution-ready plan. Use when the user says "autoplan", "review this plan", or wants one-pass plan hardening before coding.
---

# Autoplan

One-pass plan hardening. No long ceremonies.

## Steps
1. Read the plan/spec and relevant code.
2. Run a **CEO review**: outcome, scope cuts, sequencing, top risks.
3. Run an **Eng review**: architecture, contracts, edge cases, tests, rollout.
4. If UI is involved, run a **Design review**: hierarchy, states, accessibility.
5. Merge into one decision-complete plan.

## Output
```markdown
## Autoplan
### Outcome
### Final plan (numbered)
### Decisions (kept/changed/cut)
### Test plan
### Rollout / rollback
### Risks
### Open questions (only if blocking)
### Not checked / top risk
```
If no blocking questions remain, say "Ready to implement."
