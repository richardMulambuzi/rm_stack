# rm_stack

An OpenCode agent org that plans like a company and refuses to ship slop.

`rm_stack` is a working OpenCode V2 profile: 34 senior agents, their context files, skills, commands, and hooks that run a 30+ agent engineering org from one directory. Clone it, run one script, restart OpenCode.

## The problem

Most AI coding setups fail in one of two ways.

The first is **speed without discipline**. The agent writes working code and leaves behind narration comments, workaround shims, and prose full of "delve" and "pivotal". It ships, and the mess compounds.

The second is **discipline without a spine**. The rules are written down, and nothing enforces them. Every session starts by re-reading the same instructions, and every session the agent quietly ignores them.

`rm_stack` is built to close both gaps at once. Two lines of thought are deliberately mixed here, and they are mixed on purpose.

## Two parents, two jobs

`rm_stack` carries ideas from two open-source projects, and they govern different halves of the org.

| Source | Who follows it | What it contributes |
|---|---|---|
| [gstack](https://github.com/garrytan/gstack) | The CEO and the user | Plan-first workflow. Nothing executes before a plan is approved. Org chart, role ownership, review gates. |
| [pstack](https://github.com/cursor/plugins/tree/main/pstack) | The VP of Engineering | Craft discipline. Cut the commentary, cut the slop, interrogate the requirements, fix the root cause. |

The split is the point. gstack decides *what* gets built and *who* signs off. pstack decides *how* the code is written once work starts. A plan-first CEO and a slop-hating engineering org do not fight here, because they are answering different questions.

The 24 one-line principles in `skills/principle-*` are pstack's, ported verbatim. The org structure, review order, and approval gates are gstack's, and they stay.

## Features

| Feature | What it does |
|---|---|
| 93 skills | Loaded on demand by the agent, or by name. Includes pstack craft/principles, pstack-inspired analysis/verification skills, gstack-inspired planning/shipping/QA skills, and workflow/dev skills. |
| Craft auto-wiring | `context/engineering-intelligence.md` section 7 routes commits through `no-comments`, prose through `unslop`, and risky diffs through `interrogate`. |
| Pre-commit craft gate | A git hook that hard-blocks any commit whose staged lines contain AI slop or an em dash. |
| Release/CI gate | `scripts/verify-repo.sh` + `scripts/smoke-skills.sh` + GitHub Actions check skill frontmatter, README counts, required files, key flow entrypoints, and conflict markers. |
| Destructive-command guard | `opencode.json` permissions deny/ask on dangerous shell actions (force-push main, hard reset, rm -rf, DB drops, etc.) plus `safety-guard` skill/command. |
| Two installers | `install.sh` puts the profile in place. `install-craft-gate.sh` arms the gate in any repo you own. |
| Senior-only org | 34 custom agents. Every role is senior, with four developer slots: `be-senior-1`, `be-senior-2`, `fe-senior-1`, and `fe-senior-2`. |
| Plan-first org | Global `instructions` force-load the planning, memory, and routing protocol files into every session. |
| Multi-model routing | `plugins/model-router/index.ts` plus `model-routing.json` bind each agent to healthy free OpenCode models with fallback. |
| Guarded delegation | `task-management` guard enforces reporting lines, one owner per file, retries with backoff, timeouts, and poison-pill escalation. |
| MCP servers | Five local servers: `fetch`, `filesystem`, `kogiqa-browser`, `playwright`, and `sequential-thinking`. |
| Engineering Intelligence | Every task ends with rationale, alternatives considered, risks, and next actions, not just a diff. |

## Skills (high level)

- **Craft/principles (pstack):** `no-comments`, `unslop`, `interrogate`, `principle-*`, `tdd`, `context7`, `task-management`.
- **Debug/analysis (pstack-inspired, OpenCode-adapted):** `architect`, `blast-radius`, `correct`, `how`, `why`, `recall`, `reflect`, `show-me-your-work`, `teach`, `technical-writing`, `sharpen`, `reframe`, `benchmark-checklist`.
- **Exploration/verification (pstack-inspired, OpenCode-adapted):** `arena`, `swarm`, `figure-it-out`, `no-prose`, `in-your-own-words`, `ketchup`, `bro`, `typescript-best-practices`, `create-verification-skill`, `maintain-verification-skill`, `create-formal-verification-skill`, `maintain-formal-verification-skill`, `statechart`, `setup-pstack`.
- **Planning/shipping/QA (gstack-inspired, OpenCode-adapted):** `office-hours`, `plan-ceo-review`, `plan-eng-review`, `plan-design-review`, `autoplan`, `review`, `ship`, `land-and-deploy`, `document-release`, `retro`, `design-consultation`, `design-shotgun`, `design-html`, `design-motion`, `benchmark`, `canary`, `qa`, `learn`, `context-save`, `context-restore`, `setup-deploy`, `safety-guard`.
- **Workflow/dev:** `caveman`, `diagnosing-bugs`, `find-skills`, `grill-me`, `grill-with-docs`, `improve-codebase-architecture`, `shadcn`, `to-prd`, `triage`, `typescript-advanced-types`, `vercel-react-best-practices`, `web-design-guidelines`, `writing-skills`.
- **Recommended global companion (optional):** `hallmark` design skill (`npx skills add nutlope/hallmark -g`) and `puppeteer-core` for screenshot capture (`npm i -g puppeteer-core`).

## Install

```sh
git clone https://github.com/richardMulambuzi/rm_stack.git
cd rm_stack
./install.sh
```

`install.sh` copies the stack into `${OPENCODE_HOME:-$HOME/.config/opencode}`. It never deletes existing files and it skips `.git` and itself. Any destination file whose content differs is copied to `<profile>/.install-backup-<timestamp>/` before it is overwritten, so a local edit is never lost silently. Restart OpenCode afterwards.

Set `OPENCODE_HOME` to install somewhere else:

```sh
OPENCODE_HOME=/tmp/profile ./install.sh
```

### Check the install

```sh
./verify.sh                              # checks ~/.config/opencode
./verify.sh /tmp/profile ~/path/to/repo  # also checks the gate in that repo
```

`verify.sh` reports a PASS or FAIL for the profile config, the section 7 craft wiring, the model router, the skill count, skill frontmatter, and the gate source. It exits non-zero if anything failed.

### Arm the commit gate in one of your repos

```sh
./install-craft-gate.sh ~/path/to/repo
```

This copies `scripts/pre-commit-craft-gate.sh` to `<repo>/.git/hooks/pre-commit`. The next commit inspects its own staged additions and refuses if they contain slop vocabulary or an em dash, with an escape hatch for the rare case you mean it:

```sh
SKIP_CRAFT_GATE=1 git commit -m "..."
```

The gate catches vocabulary and punctuation. It cannot judge whether a comment earns its place, so it prints a reminder to run `no-comments` and leaves that call to the agent.

## What is inside

```
opencode.json          V2 agents, permissions, MCP, and routing config
model-routing.json     per-agent free-model chains and retry policy
config/org-structure.json  canonical org chart, delegation rules, resilience policy
dcp.jsonc              context compression policy
context/               protocol files force-loaded into every session
  agent-operating-protocol.md   org, delegation, retry, and escalation rules
  engineering-intelligence.md   review, reporting, and craft-gate wiring
  routing-protocol.md           model fabric and failover rules
skills/                93 skill directories, each with SKILL.md
commands/              slash commands (includes review/ship/autoplan/retro/office-hours/safety-guard wrappers)
plugins/model-router/index.ts  binds agents to healthy models at startup
tool/env/index.ts      loads .env values into process.env for tools and agents
scripts/               model-probe.mjs, pre-commit-craft-gate.sh
install.sh             install the profile (backs up files it overwrites)
install-craft-gate.sh  install the commit gate into a repo
verify.sh              check that an install actually landed
```

## Credits

The org skeleton is [gstack](https://github.com/garrytan/gstack) by Garry Tan. The craft skills are [pstack](https://github.com/cursor/plugins/tree/main/pstack) by poteto. Both are MIT licensed. `context/openagents-repo/` and the agent registry in `config/` derive from OpenAgents Control.

MIT. See [LICENSE](LICENSE).
