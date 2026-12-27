---
name: setup-deploy
description: Create or verify a deployment setup checklist for the project. Use when the user asks how to deploy, wants a deploy plan, or needs CI/CD/release setup guidance.
---

# Setup Deploy

Make deployment explicit.

## Steps
1. Detect stack and current deploy signals (Dockerfile, CI, hosting config, scripts).
2. Define environments, build command, runtime config/secrets, health check, rollback.
3. Produce a minimal deploy checklist/runbook.

## Output
```markdown
## Deploy Setup
### Stack / target
### Prereqs
### Build & release steps
### Config/secrets (names only)
### Health checks
### Rollback
### Gaps / not verified
```
Never print secrets. Prefer existing project conventions.
