---
name: setup-pstack
description: "Set up or refresh an rm_stack/OpenCode environment: install the profile, verify wiring, understand model routing and org structure, and confirm key skills/commands are available. Use when onboarding a machine, after pulling rm_stack updates, or when the user asks to set up pstack/rm_stack."
---

# /setup-pstack (rm_stack edition)

Adapted from pstack's setup concept for OpenCode. No Cursor rules, no poteto config.

## Goal
Make the local OpenCode profile match rm_stack and be ready to work.

## Steps

1. **Install/refresh profile** (non-destructive):
   - From repo root: `./install.sh` (or `OPENCODE_HOME=~/.config/opencode ./install.sh`).
   - Note the backup dir it prints.

2. **Verify**:
   - Run `./verify.sh`. Fix any missing files/wiring before proceeding.
   - Confirm: `~/.config/opencode/opencode.json`, `config/model-routing.json`, `config/org-structure.json`, `plugins/model-router/index.ts`, `commands/`, `context/`, `skills/`.

3. **Model routing (source of truth)**:
   - Read `config/model-routing.json` for per-agent chains, fallbacks, cooldowns, and provider allowlist.
   - Read `config/org-structure.json` for roles, delegation, and resilience.
   - Do not invent model IDs; use `/model-health` or repo config to confirm.

4. **Skills/commands sanity**:
   - List `skills/` and `commands/` counts; ensure frontmatter `name:` matches directory.
   - If a skill was added only globally (`~/.agents/skills`), copy into repo `skills/` when the repo should ship it.

5. **Safety**:
   - Never overwrite unrelated user files outside the OpenCode home without backup.
   - Keep secrets/tokens out of commits. Use git credential helper or env vars.

## Report
State: installed/refreshed (or not), verify result, routing/org files present, any missing pieces, and next action.

## Evidence / not checked
List commands run and anything not verified (e.g. live model health, auth).
