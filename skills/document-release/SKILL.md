---
name: document-release
description: Update docs and release notes to match what shipped. Use after a feature/fix lands or before release to keep README/changelog/docs truthful.
---

# Document Release

Make docs match reality.

## Steps
1. Read the diff/PR/release scope.
2. Identify user-visible or operator-visible changes.
3. Update only relevant docs: README, changelog, migration notes, config examples.
4. Remove stale claims; do not add marketing fluff.

## Checklist
- New/changed commands, flags, config, files, or workflows documented.
- Breaking changes called out with migration.
- Examples still work.

## Output
List files changed and what was verified/not verified.
