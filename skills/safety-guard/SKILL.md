---
name: safety-guard
description: Safety check before destructive or high-risk actions. Use before deleting data, force-pushing, dropping tables, changing prod infra, or running risky shell commands.
---

# Safety Guard

Pause before irreversible actions.

## Checklist
1. **Identify risk**: data loss, secret leak, prod impact, irreversible git history rewrite, service outage.
2. **Prefer safe alternative**: backup, dry-run, new branch, `--force-with-lease` on feature branch, transaction/rollback plan.
3. **Confirm scope**: exact command, target env, affected files/tables/cluster.
4. **Gate**: if action is destructive and user did not explicitly ask, stop and ask. If asked, state risk in one line before running.

## Hard stops (unless user explicitly confirms)
- `rm -rf` on broad paths, `git reset --hard` on dirty work, force-push to `main`, DB drop/truncate, prod deploy/delete.

## Output
State: risk, safer option, exact command, confirmation status.
