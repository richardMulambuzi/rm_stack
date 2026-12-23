# Qoreban Model Fabric — Routing & Failover Protocol (compact)

> Loaded into every agent. The fabric: `~/.config/opencode/model-routing.json`
> (chains + capabilities) + `plugins/model-router/index.ts` (startup routing) +
> `scripts/model-probe.mjs` (health measurement) + `/model-health` command.

## How models are selected
- Every agent has an ordered chain of OpenCode free models for its role. Provider policy allows only `opencode` — no external providers.
- At opencode startup the router plugin walks your chain and binds you to the **first healthy model**.
- Health = measured by probe (`ok`, latency, timestamp). A model failing a probe is skipped for 10 minutes (cooldown), then automatically re-eligible (recovery detection).
- You do NOT choose your own model. If you are curious which model you are running on, check the session model indicator — never assume.

## Failure classification (report the CLASS, not just the error)
When a model call fails or returns garbage, state one of:
`AUTH` (401/403) · `OUTAGE` (5xx/connection) · `RATE_LIMIT` (429) · `TOKEN_LIMIT` · `CONTEXT_OVERFLOW` · `TIMEOUT` · `EMPTY_RESPONSE` · `MALFORMED` (unparseable/tool-call invalid) · `CAPABILITY_GAP` (model can't do the task type) · `LOW_QUALITY` (wrong format, contradictions, hallucination indicators).

## Rules for ALL agents
1. On failure: report the failure class + what you attempted, then STOP and record it with `task-management guard fail <agent> <task> <CLASS> "<evidence>"`.
2. Transient classes (`OUTAGE`, `RATE_LIMIT`, `TIMEOUT`, `EMPTY_RESPONSE`) retry the same owner with exponential backoff: max 2 retries (3 attempts), base delay 2000ms, factor 2, cap 30000ms, attempt timeout 15 min, heartbeat 60s. Wait for `nextRetryAt`; never retry during cooldown.
3. Poison-pill classes (`AUTH`, `MALFORMED`, `CAPABILITY_GAP`, `LOW_QUALITY`, `BOUNDARY_BREACH`, `HALLUCINATION`, `INVALID_INPUT`) and any unknown class are NEVER retried unchanged. Halt, quarantine evidence, and escalate immediately. `TOKEN_LIMIT`/`CONTEXT_OVERFLOW` compact scoped context first, then retry within budget.
4. Never silently degrade output quality to survive. A wrong answer is worse than an honest failure report.
5. Token-efficient failover: when re-dispatched after a failure, work from the compact task state in the re-dispatch prompt — never request the full original context again.

## Rules for builder (orchestrator)
1. Before delegating, classify the task: simple lookup → lightweight tier; standard implementation → role tier; deep analysis/architecture → analysis tier; audio input/output → speech-agent; large context (>200k needed) → prefer chains whose primary has ≥1M ctx.
2. If a subagent returns a failure-class report: require its guard retry cooldown, then re-dispatch the SAME owner after backoff (max 2 retries total). If it fails again with the same class after exhausting retries, run `/model-health`, then tell the user to run `/reload` (or restart opencode) so the router re-binds agents onto healthy models. Do NOT retry poison pills or retry past the budget (loop prevention).
3. Never delegate around a failed quality gate. Model failover never bypasses security → QA → review ordering.
4. Keep delegation prompts scoped: file paths + contracts + acceptance criteria only. No wholesale memory dumps.

## Speech pipeline (speech-agent)
- STT: POST multipart to `https://api.groq.com/openai/v1/audio/transcriptions` (`whisper-large-v3-turbo`, fallback `whisper-large-v3`), temperature 0.
- TTS: POST JSON to `https://api.groq.com/openai/v1/audio/speech` (`canopylabs/orpheus-v1-english` voice=autumn; arabic variant voice=abdullah), response_format wav, write to temp file, return path.
- Leaf specialists return audio requirements to their manager; builder, cto, tech-lead, qa-engineer, security-engineer, and devops-engineer delegate speech work to speech-agent and consume its transcript/file path. No other agent calls audio endpoints directly.
