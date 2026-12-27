---
name: land-and-deploy
description: Land a PR/branch and verify deployment readiness. Use when user asks to merge and deploy/land. Emphasizes safe merge, post-merge verification, and rollback.
---

# Land and Deploy

Land carefully, verify after.

## Steps
1. Confirm PR/branch is approved or user explicitly asked to merge.
2. Check mergeability and required status.
3. Merge (no force). Record merge commit/URL.
4. Verify post-merge: CI status, deploy/health signal if available, smoke check.
5. If failure: stop, report impact, propose rollback/revert.

## Output
```markdown
## Land & Deploy
### Merged
### Verification
### Result
### Rollback plan / next action
```
Never claim deployed/healthy without evidence.
