---
name: plan-design-review
description: Design/UX plan review. Use when a plan touches UI, copy, interaction, accessibility, or visual hierarchy and needs a senior design critique before build.
---

# Plan Design Review

Review a UI/UX plan as a senior product designer. Optimize for clarity, trust, and accessibility.

## Inputs
- Plan/spec/screenshots/components/routes. Read the actual UI code when available.

## Review
1. **User job**: what is the user trying to do?
2. **Information hierarchy**: what should be seen first/second/never.
3. **Interaction**: states (loading/empty/error/success/disabled), feedback, undo, destructive actions.
4. **Accessibility**: keyboard, focus, labels, contrast, semantics, responsive behavior (WCAG-minded).
5. **Copy**: clear, specific, honest. No vague errors.
6. **Visual consistency**: reuse existing components/tokens; avoid one-off styles.

## Output
```markdown
## Design Review
### User job
### What works
### Issues (severity + fix)
### Missing states
### Accessibility checks
### Recommended changes (ordered)
### Not checked / top risk
```
Prefer concrete fixes tied to components/files.
