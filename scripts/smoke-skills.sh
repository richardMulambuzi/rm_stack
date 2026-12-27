#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
fail=0
check(){ if [[ -f "$ROOT/$1" ]]; then echo "PASS  $1"; else echo "FAIL  missing $1"; fail=1; fi }
# key flow entrypoints
for f in \
  skills/office-hours/SKILL.md skills/plan-ceo-review/SKILL.md skills/plan-eng-review/SKILL.md skills/autoplan/SKILL.md \
  skills/review/SKILL.md skills/ship/SKILL.md skills/document-release/SKILL.md skills/land-and-deploy/SKILL.md \
  skills/qa/SKILL.md skills/canary/SKILL.md skills/benchmark/SKILL.md \
  skills/design-consultation/SKILL.md skills/design-shotgun/SKILL.md \
  skills/diagnosing-bugs/SKILL.md skills/why/SKILL.md skills/how/SKILL.md \
  skills/create-verification-skill/SKILL.md skills/maintain-verification-skill/SKILL.md \
  skills/safety-guard/SKILL.md \
  commands/review.md commands/ship.md commands/autoplan.md commands/office-hours.md commands/retro.md commands/safety-guard.md
do check "$f"; done

# command -> skill references exist (best effort)
if grep -RIn "skill" "$ROOT/commands/review.md" "$ROOT/commands/ship.md" "$ROOT/commands/safety-guard.md" >/dev/null 2>&1; then
  echo "PASS  command wrappers reference skills"
else
  echo "FAIL  command wrappers missing skill reference"; fail=1
fi

if [[ $fail -eq 0 ]]; then echo "OK: smoke passed"; else echo "ERROR: smoke failed"; exit 1; fi
