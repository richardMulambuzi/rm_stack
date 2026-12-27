---
name: benchmark
description: Run a performance baseline/benchmark for a page, API, or command. Use when the user asks to measure speed, regressions, or before/after performance.
---

# Benchmark

Measure before claiming improvement.

## Steps
1. Define metric, workload, and environment (machine, build mode, dataset).
2. Capture baseline with the real command/tool.
3. If comparing, change one thing and re-measure.
4. Report numbers, variance, and what limits the result.

## Output
```markdown
## Benchmark
### What was measured
### Environment
### Baseline
### After (if any)
### Delta
### Limits / not measured
```
No benchmark = no performance claim.
