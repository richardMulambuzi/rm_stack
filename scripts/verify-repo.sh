#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
fail=0
pass() { printf 'PASS  %s\n' "$1"; }
bad()  { printf 'FAIL  %s\n' "$1"; fail=1; }

# required files
for f in opencode.json model-routing.json config/org-structure.json context/agent-operating-protocol.md context/engineering-intelligence.md context/routing-protocol.md plugins/model-router/index.ts; do
  if [[ -f "$ROOT/$f" ]]; then pass "present: $f"; else bad "missing: $f"; fi
done

# skill frontmatter/name match
skill_total=0
skill_bad=0
for d in "$ROOT"/skills/*; do
  [[ -d "$d" ]] || continue
  skill_total=$((skill_total+1))
  name="$(basename "$d")"
  sf="$d/SKILL.md"
  if [[ ! -f "$sf" ]]; then bad "missing SKILL.md: skills/$name"; skill_bad=$((skill_bad+1)); continue; fi
  fm_name="$(python3 -c "p='$sf'; t=open(p).read().splitlines(); name=''; 
inm=False
for i,l in enumerate(t[:60]):
  if i==0 and l.strip()=='---': inm=True; continue
  if inm and l.strip()=='---': break
  if inm and l.startswith('name:'): name=l.split(':',1)[1].strip().strip('\"\''); break
print(name)" )"
  if [[ "$fm_name" != "$name" ]]; then bad "frontmatter name mismatch: skills/$name (name: ${fm_name:-<none>})"; skill_bad=$((skill_bad+1)); fi
done
if [[ $skill_bad -eq 0 ]]; then pass "skill frontmatter matches dirs ($skill_total skills)"; fi

# README count matches
readme_count="$(grep -oE '[0-9]+ skill directories' "$ROOT/README.md" | head -1 | grep -oE '[0-9]+' || true)"
if [[ "$readme_count" == "$skill_total" ]]; then
  pass "README skill count matches ($skill_total)"
else
  bad "README skill count mismatch (README=${readme_count:-none}, actual=$skill_total)"
fi

# feature table count matches
feature_count="$(grep -oE '\| [0-9]+ skills \|' "$ROOT/README.md" | head -1 | grep -oE '[0-9]+' || true)"
if [[ "$feature_count" == "$skill_total" ]]; then
  pass "README feature skill count matches ($skill_total)"
else
  bad "README feature skill count mismatch (feature=${feature_count:-none}, actual=$skill_total)"
fi

# command files exist
cmd_total=$(find "$ROOT/commands" -maxdepth 1 -type f -name '*.md' | wc -l | tr -d ' ')
if [[ "$cmd_total" -gt 0 ]]; then pass "commands present ($cmd_total)"; else bad "no commands found"; fi

# no conflict markers
if grep -RInE "^(<{7}|>{7})" "$ROOT/README.md" "$ROOT/skills" "$ROOT/commands" "$ROOT/context" >/dev/null 2>&1; then
  bad "conflict markers found"
else
  pass "no conflict markers"
fi

if [[ $fail -eq 0 ]]; then echo; echo "OK: repo verification passed"; else echo; echo "ERROR: repo verification failed"; exit 1; fi
