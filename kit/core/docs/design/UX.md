---
policy: ux-accessibility
version: 1.0
owner: "design lead + accessibility champion"
enforced_by: [skill ux-ui-guidelines, verifier subagent, REVIEW.md pass 4]
---

# UX and accessibility principles (source of truth)

## Accessibility: WCAG 2.2 AA is the floor (EU Accessibility Act applies)
- Text contrast ≥ 4.5:1 (large text ≥ 3:1). Use the tokens in DESIGN-SYSTEM.md.
- Everything works by keyboard. Visible focus ring. Logical tab order. No keyboard traps.
- Every input has a programmatic label. Errors are announced (`aria-live="polite"`) and linked (`aria-describedby`).
- Targets ≥ 24x24 CSS px (we use 44x44 for primary actions).
- No information by color alone. Motion respects `prefers-reduced-motion`.
- Images have alt text; decorative images have `alt=""`.

## UX rules
- One primary action per view.
- Destructive actions: confirm, state consequences, offer undo where possible.
- Never lose user input on error. Validate inline, on blur, not on every keystroke.
- Show system status within 1s (skeleton or progress text).
- Copy follows DESIGN-SYSTEM.md "Voice and copy".

## Front-end workflow (playbook Stage 2 and 4)
1. Product owner mocks the UI in Claude Design from `intent.md`, iterates, exports to Claude Code.
   Store the export or link in `spec.md` → Design → UI.
2. Engineer gives Claude a browser/screenshot MCP tool plus the mock.
3. Loop: implement → screenshot → compare with mock → adjust. Usually 2-3 rounds.
4. Verifier checks keyboard path and the four states before "done".
