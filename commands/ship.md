---
description: Safe ship workflow (checks, PR, merge/readiness)
---

# Ship Command

Use the `ship` skill.

## Instructions
1. Confirm branch and scope (`git status`, `git diff --stat`).
2. Run relevant checks; report what ran.
3. Prepare PR/merge notes with risks and rollback.
4. Use `land-and-deploy` skill when the user asks to merge and deploy.
