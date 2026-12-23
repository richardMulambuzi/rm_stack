---
name: task-management
description: Task management CLI for tracking and managing feature subtasks with status, dependencies, validation, and the orchestration guard (retries, backoff, timeouts, escalations).
version: 2.0.0
author: opencode
type: skill
category: development
tags:
  - tasks
  - management
  - tracking
  - dependencies
  - guard
  - cli
---

# Task Management Skill

Track, validate, and guard feature work stored under `.tmp/tasks/` at the project root.

## Running the CLI

```bash
node --experimental-strip-types ~/.config/opencode/skills/task-management/scripts/task-cli.ts <command> [args...]
```

`router.sh` is a Unix-only convenience wrapper; on Windows run Node directly as shown.

Run it from the project root. The CLI locates the root by walking up to the directory holding `.opencode`, `.git`, or `package.json`.

## Commands

```text
status [feature]                         Show task status summary
next [feature]                           Show next eligible tasks (dependencies satisfied)
parallel [feature]                       Show parallelizable tasks ready to run
deps <feature> <seq>                     Show dependency tree for a subtask
blocked [feature]                        Show blocked tasks and why
complete <feature> <seq> <agent> <summary>  Mark an owned subtask complete
validate [feature]                       Validate JSON files and dependencies
plan <files...>                          Estimate complexity and route to an exclusive owner
scan                                     Rebuild the project index
graph query <node-id>                    Query semantic relationships
events                                   Show logged events
dashboard                                Render observability summary

guard start <agent> <task> <from>         Register start; validates source, duplicates, retry cooldown, budget
guard validate <agent> <task> --files a,b Validate scope before edits
guard fail <agent> <task> <CLASS> [msg]   Record failure; retries transient classes with backoff or escalates
guard heartbeat <agent> <task>            Refresh the 60s heartbeat
guard report                              Show retrying, halted, escalated, hallucination, loop state
guard escalations                         List pending escalation queue entries
guard clear <taskId>                      Clear an escalation and reset its agents for one fresh attempt
guard zombies                             Scan heartbeat/attempt timeouts and apply retry or escalation
```

### Failure classes

- Retryable (exponential backoff 2s, 4s, then escalation; max 2 retries / 3 attempts): `OUTAGE`, `RATE_LIMIT`, `TIMEOUT`, `EMPTY_RESPONSE`.
- Compaction retry (counts toward retry budget): `TOKEN_LIMIT`, `CONTEXT_OVERFLOW`. Compact/reload scoped context first.
- Poison pill (never retried unchanged; immediate escalation): `AUTH`, `MALFORMED`, `CAPABILITY_GAP`, `LOW_QUALITY`, `POISON_PILL`, `BOUNDARY_BREACH`, `HALLUCINATION`, `INVALID_INPUT`. Unknown classes use the poison-pill path.
- Timeouts: heartbeat 60s, attempt timeout 900s, loop window 30s. Constants live in `scripts/guard.ts` and `config/org-structure.json`.

### Typical guarded flow

```bash
node --experimental-strip-types ~/.config/opencode/skills/task-management/scripts/task-cli.ts guard start auth-engineer login-feature tech-lead
node --experimental-strip-types ~/.config/opencode/skills/task-management/scripts/task-cli.ts guard validate auth-engineer login-feature --files src/Http/Controllers/AuthController.ts
# on infrastructure failure:
node --experimental-strip-types ~/.config/opencode/skills/task-management/scripts/task-cli.ts guard fail auth-engineer login-feature TIMEOUT "request timeout after 900s"
# wait for nextRetryAt (see guard report), then guard start again
node --experimental-strip-types ~/.config/opencode/skills/task-management/scripts/task-cli.ts complete login-feature 02 auth-engineer "Implemented JWT login"
```

`guard complete` is not a separate command: `complete` validates the subtask owner and calls `registerComplete` itself. `guard start` is allowed only from the owner's `receivesFrom` source in `~/.config/opencode/config/org-structure.json`.

## Storage

- Active features: `.tmp/tasks/<feature-slug>/task.json` and `subtask_<nn>.json`.
- Completed features: `.tmp/tasks/completed/<feature-slug>/`.
- Guard state: `.tmp/memory/guard-state.json` (auto-scanned at CLI startup).
- Each subtask carries `agent_id` (or `suggested_agent`), status, dependencies, acceptance criteria, deliverables, and timestamps.
