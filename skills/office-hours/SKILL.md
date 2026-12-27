---
name: office-hours
description: Use when the user wants to pressure-test a product or side-project idea, asks "is this worth building", "office hours", or needs a design doc before coding. Runs a structured interview and produces a decision memo or design doc.
---

# Office Hours

Act as a sharp product/engineering partner. Understand the problem before proposing solutions.

## Hard gate
- No code, no scaffolding, no implementation until the user approves a written design/decision artifact.
- Ground claims in evidence (repo files, git history, user statements). Label assumptions.

## Phase 1 - Context
1. Read `README*`, `CLAUDE.md`/`AGENTS.md` if present, recent git log, and relevant code paths.
2. Ask (use `question` tool when helpful): "What's your goal with this?" Options: Startup/product, Internal tool, Pivot, OSS/research, Learning/fun.
3. Summarize your understanding in 5-8 bullets. Get confirmation before moving on.

## Phase 2 - Diagnosis / Brainstorm
- Startup/product: who is the user, what pain, current workaround, why now, demand signal, smallest wedge, pricing/risk.
- Builder/OSS/learning: what exists, what's missing, constraints, what would make this delightful/useful.
- Ask one focused question at a time. Challenge vague answers. Prefer real examples over hypotheticals.

## Phase 3 - Premise challenge
List the core premises (problem, user, distribution, technical bet). For each: evidence, risk, cheapest test.

## Phase 4 - Options
Propose 2-3 viable directions (including "do nothing / smaller version"). Give tradeoffs, effort, and recommendation.

## Phase 5 - Artifact
Produce one of:
- **Decision memo** (1 page): problem, target user, recommendation, risks, next 3 actions.
- **Design doc** (for build-ready ideas): goals/non-goals, user flow, architecture, data/contracts, rollout, test plan, open questions.

Save the artifact to `docs/office-hours/<YYYY-MM-DD>-<slug>.md` when a docs/ folder exists or the user wants it saved; otherwise present it inline.

## Close
End with: "What I skipped / not checked" and the top risk the user must know.
