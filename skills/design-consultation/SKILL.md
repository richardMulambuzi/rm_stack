---
name: design-consultation
description: Create or refine a design direction for a product/feature. Use when the user wants a design system direction, UI mood, layout plan, or brand-aware UI spec before building.
---

# Design Consultation

Build a clear design direction before code.

## Inputs
- Product goal, audience, platform, constraints, existing brand/tokens/screens.

## Steps
1. Gather context: read existing UI, tokens, components, screenshots if provided.
2. Define: user, tone, visual direction, typography, color, spacing, motion, accessibility.
3. Produce a small design brief + component/layout guidance.
4. If UI is implemented or mockable, capture a screenshot/preview (Playwright MCP or existing screenshot) and run a quick anti-slop check (hallmark skill if available; otherwise check for generic font/color/layout/over-animation smells).

## Output
```markdown
## Design Brief
### Product / user
### Direction (3-5 adjectives)
### Layout and hierarchy
### Tokens (type/color/space/radius/shadow)
### Components/states to reuse
### Accessibility notes
### Visual QA (screenshot/evidence)
### Risks / not checked
```
Keep it compatible with existing design system. Prefer reuse over novelty.
