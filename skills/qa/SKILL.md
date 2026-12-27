---
name: qa
description: QA a changed flow using real checks. Use when the user asks to test a feature, verify a bug fix, or smoke-test UI. Prefer Playwright MCP/KogiQA browser for web flows and project tests for APIs.
---

# QA

Test the real behavior. No "looks good" without evidence.

## Steps
1. Identify changed behavior, acceptance criteria, and risk areas (auth, data mutation, payments, permissions, mobile layout).
2. Pick the cheapest credible check first:
   - API/logic: existing unit/integration tests, CLI, curl.
   - Web UI: Playwright MCP (or KogiQA browser) for real flow.
   - Static confidence: typecheck/lint/build when relevant.
3. For web flows, run a real path:
   - open page -> perform action -> assert visible result/network/resulting state.
   - capture evidence: command output, screenshot path, or trace/video path when available.
   - check console errors and obvious broken network responses.
4. Report pass/fail/gaps with exact commands and what was not tested.

## Output
```markdown
## QA Report
### Scope
### Environment / runtime (browser, server, test command)
### Checks run
- command/flow: ...
  evidence: ...
### Results
- PASS/FAIL: ...
### Bugs/gaps found
### Not tested / risk
```

## Rules
- Prefer project-native test commands before ad-hoc checks.
- If browser runtime is unavailable, say "not tested in browser" and run the next best check.
- Never claim cross-browser/mobile coverage unless it was run.
