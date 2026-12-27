---
name: qa
description: QA a changed flow using real checks. Use when the user asks to test a feature, verify a bug fix, or smoke-test UI. Prefer Playwright/agent-browser for web flows and project tests for APIs.
---

# QA

Test the real behavior.

## Steps
1. Identify changed behavior and acceptance criteria.
2. Pick the cheapest credible check: unit/integration test, CLI command, curl, or Playwright browser flow.
3. Run it. Capture evidence (output, screenshot path, test result).
4. Report pass/fail and gaps.

## Output
```markdown
## QA Report
### Scope
### Checks run
### Results
### Bugs/gaps found
### Not tested
```
For web UI, prefer Playwright MCP or agent-browser; state if browser not available.
