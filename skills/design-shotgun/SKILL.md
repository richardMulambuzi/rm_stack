---
name: design-shotgun
description: Generate multiple design variants for a UI problem and compare them. Use when the user wants options, A/B/C directions, or a quick visual exploration before committing.
---

# Design Shotgun

Explore a few options, then pick one.

## Steps
1. State the UI problem and constraints.
2. Produce 2-3 distinct variants (A/B/C) with layout, copy, component choices, and tradeoffs.
3. Recommend one variant with reason.
4. For implemented UI, capture screenshots (Playwright MCP/agent-browser) and do a quick anti-slop/a11y pass (hallmark/web-design-guidelines if available).

## Output
For each variant:
- Name
- Layout sketch (text)
- Why it works
- Risk/cost

Then: **Recommendation** and **Not checked**.
If the user wants real mockups/code, implement only after they pick a variant.
