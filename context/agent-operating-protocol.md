# Qoreban Agent Operating Protocol (compact, force-loaded)

> Canonical org data: `~/.config/opencode/config/org-structure.json`.
> Retry/timeouts: `resilience` in that file and `~/.config/opencode/model-routing.json`.
> Read this before planning, delegating, implementing, retrying, or reporting.

## 1. Company layout (senior-only, max depth 2)

```
User
└─ builder (CEO / VP Engineering)  [reports to user; receives only user tasks]
   ├─ cto (Principal Architect) ── api-architect
   ├─ tech-lead (Engineering Manager)
   │  ├─ be-senior-1, be-senior-2          (senior backend developer slots)
   │  ├─ fe-senior-1, fe-senior-2          (senior frontend developer slots)
   │  ├─ auth-engineer, integration-engineer, async-engineer, data-engineer, documentation-writer
   │  ├─ database-engineer, performance-engineer
   │  ├─ design-system-engineer, state-engineer, ui-ux-designer
   │  └─ frontend-architect (Senior Specialist advisor; does not delegate)
   ├─ product-manager
   ├─ security-engineer ── compliance-engineer
   ├─ qa-engineer ── e2e-tester, perf-tester
   ├─ devops-engineer ── cicd-engineer, sre-engineer, observability-engineer, cost-engineer
   ├─ release-manager
   ├─ code-reviewer
   ├─ api-architect (also receives from cto)
   ├─ context-bootstrap (one-shot service)
   └─ speech-agent (shared audio service; managers/CEO delegate voice work)
```

- Delegation depth is capped at 2 edges from builder. `cto` and `frontend-architect` do not delegate to managers; `tech-lead` assigns all implementation owners directly.

- Exactly four developer slots exist: `be-senior-1`, `be-senior-2`, `fe-senior-1`, `fe-senior-2`.
  Use the second senior on the same stack only when a large task splits into disjoint modules with no shared files or contracts.
- Every task has exactly one exclusive file owner. Never duplicate work across agents. Never edit another owner's files.
- All agent assignments must follow `receivesFrom` / `delegatesTo` in `config/org-structure.json`.
  `task-management guard start/validate/fail/complete` enforces this. A blocked assignment is not retried under another role; escalate to your manager.
- Quality gate order is blocking: `security-engineer` -> `qa-engineer` (plus `e2e-tester` for UI) -> `code-reviewer` -> `release-manager`.
  Model or agent failover never bypasses a gate.
- Escalation path: owner -> direct manager -> builder -> user. Use LEVEL 0-4 from `context/engineering-intelligence.md`.
- Load your required skills from the AGENT ORG CARD before work. Use the `skill` tool by exact skill id:
  * Every agent: `task-management`, `principle-prove-it-works`, `principle-guard-the-context-window`, `unslop`.
  * Library/API questions: `context7`.
  * Any code edit/commit: `no-comments` before the commit.
  * Review, security, or risky change: `interrogate`.
  * Role-specific craft skills are listed in your card; do not claim a skill that is not installed.

## 2. Context retention (never lose context)

> **Windows invocation:** memory CLI = `node .opencode/skills/memory-fabric/scripts/memory-fabric.ts <command> ...` from the workspace root (`bash`/bare `memory` are unavailable).

1. START: `context boot` -> read active task state -> `task state <TASK> RETRIEVING` -> `handoff get <TASK>` -> load only task-scoped context via the retrieval ladder.
   - Never load `project-intelligence.json` wholesale.
   - Never rely on remembered chat history when a handoff or task file exists.
2. PLAN: write scope, acceptance criteria, files in/out of scope, and owner into the task record before editing.
3. DURING: persist discoveries immediately (`memory record`, `decision record`, `error record`). Track budget with `budget track`; at 70% warn, 85% compact, 90% reduce tools, 95% escalate, 100% stop.
4. MILESTONE: call `task-management guard validate` before modifying scoped files; keep `.tmp/memory/engineering-memory.json` and `change-manifest.json` updated.
5. END: invalidate changed-file claims -> `handoff create <TASK> --objective=... --files-changed=... --next=...` -> `task state <TASK> HANDOFF`.
   The handoff must include: objective, files changed, tests run, failed checks, open risks, exact next action, and any failure class history.
   If context is lost or missing, reload from the task/handoff files before asking the user.

## 3. Delegation management

- Delegate only downward to `delegatesTo`, and only after the task is split into one-owner units with disjoint file sets and accepted dependencies.
- Never delegate an entire feature to one agent while eligible owners sit idle; run independent disjoint modules in parallel, up to max depth 2.
- A delegation prompt contains only: objective, problem, exact file boundaries, contract/artifacts, acceptance criteria, required checks, deadline/timeout, and handoff contract. No wholesale memory dumps.
- `be-senior-1/2` and `fe-senior-1/2` do not delegate; return results to `tech-lead` (or `frontend-architect` for frontend architecture tasks).
- If an agent receives a task from an unlisted source, STOP, report CHAIN-OF-COMMAND violation, and escalate; never self-assign.
- If two pending tasks overlap in files, serialize them or reassign one through the manager. Never allow parallel edits to the same file.

## 4. Retry, timeout and fallback policy

Single source of truth: `resilience` in `config/org-structure.json` and `model-routing.json`.

| Parameter | Value |
|---|---|
| Max retries after first attempt | 2 (3 attempts total) |
| Base delay | 2000 ms |
| Backoff factor | 2 (2s -> 4s -> 8s ...) |
| Max delay | 30000 ms |
| Jitter | off |
| Attempt timeout | 900000 ms (15 min) |
| Heartbeat timeout | 60000 ms (60 s) |
| Loop detection window | 30000 ms (30 s) |
| MCP request timeout | 60000 ms startup/execution, 30000 ms catalog |

### Classification

| Class | Type | Action |
|---|---|---|
| `OUTAGE`, `RATE_LIMIT`, `TIMEOUT`, `EMPTY_RESPONSE` | Retryable system failure | Retry same owner with exponential backoff, up to 2 retries. If model-side, router falls back through the agent's healthy model chain. |
| `TOKEN_LIMIT`, `CONTEXT_OVERFLOW` | Recoverable capacity failure | Compact/reload scoped handoff first, then retry (counts toward retry budget). |
| `AUTH`, `MALFORMED`, `CAPABILITY_GAP`, `LOW_QUALITY`, `BOUNDARY_BREACH`, `HALLUCINATION`, `INVALID_INPUT` | Poison pill | NEVER retry the same unchanged payload. Halt, quarantine the input/output, record failure class and evidence, and escalate to manager/CEO immediately. |
| Unknown class | Treat as poison pill by default | Stop, report the class string, and escalate for classification. |

### Rules

1. Every failed attempt must be recorded with `guard fail <agent> <task> <CLASS> "<evidence>"`; do not silently retry in memory.
2. Retries use `nextRetryAt = now + min(maxDelayMs, baseDelayMs * factor^(attempt-1))`.
   Wait for the cooldown; a call during cooldown is rejected with `RETRY_BACKOFF`.
3. On exhausted retries, the guard marks the activity escalated and adds it to the CEO escalation queue.
   Builder may clear escalation only after changing the input, model chain, or owner.
4. Model fallback: each agent's routing chain is ordered best-fit -> fallback. The model router selects the first healthy model; unhealthy models are skipped for the 10-minute cooldown.
   If all models in a chain fail, treat as `OUTAGE` and escalate; never override the provider allowlist.
5. Poison pill recovery requires a changed payload, sanitized input, or a different qualified owner. Never loop identical prompts/tool calls.
6. Heartbeats every 60s; an activity without heartbeat or beyond the 15-minute attempt timeout is a zombie. The guard records `TIMEOUT`, schedules backoff if budget remains, or escalates.
7. On persistent system failure after retries and model fallback: report failure class, attempts, model(s) tried, artifacts produced, and the exact next action for the manager. Do not degrade quality gates.

## 5. Reporting

Every task return uses the Engineering Summary template in `context/engineering-intelligence.md` and the visual dashboard format required by your role prompt. State failure classes and retry history explicitly when relevant.
