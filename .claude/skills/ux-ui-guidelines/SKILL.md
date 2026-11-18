---
name: ux-ui-guidelines
description: Use when designing, building, mocking up or reviewing any user interface, screen, component, form, dialog, copy/microcopy, or front-end code (HTML, CSS, React, etc.), or when implementing from a Claude Design export or mock.
---

# UX / UI guidelines

Sources of truth: `docs/design/DESIGN-SYSTEM.md` (tokens, components, voice) and
`docs/design/UX.md` (accessibility WCAG 2.2 AA, UX rules). Owner: design lead.

## Before building
- Use only design tokens. No hex values or off-scale spacing in components.
- Pick existing components. A new component needs a line in spec.md and design-lead sign-off.
- List the four states for every view: loading, empty, error, success.

## While building: screenshot loop
1. Implement the smallest slice.
2. Screenshot it with the `playwright` MCP server (`.mcp.json`) at 390px and 1280px, next to the mock from spec.md.
3. Compare: layout, spacing, type, color, copy. Adjust. Repeat (2-3 rounds is normal).

## Before "done" (checklist, include in your summary)
- [ ] Keyboard-only path works, focus visible, logical order, Esc closes dialogs
- [ ] Labels on every input; errors announced and linked
- [ ] Contrast ≥ 4.5:1 (tokens guarantee it unless you invented colors)
- [ ] Targets ≥ 44x44 for primary actions
- [ ] Four states implemented
- [ ] Destructive actions confirm and state consequences
- [ ] Copy: verbs on buttons, no blame, plain language
- [ ] `prefers-reduced-motion` respected
