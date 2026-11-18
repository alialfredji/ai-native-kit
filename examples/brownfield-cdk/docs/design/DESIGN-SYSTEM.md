---
policy: design-system
version: 1.0
owner: "design lead"
enforced_by: [skill ux-ui-guidelines, verifier screenshot loop, REVIEW.md pass 4]
---

# Design system (source of truth)

Replace the tokens with your brand. Claude Design exports and hand-built UI both use these names.

## Tokens
| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#FFFFFF` | page background |
| `--color-surface` | `#F5F5F5` | cards, panels |
| `--color-text` | `#111111` | body text (contrast 18.9:1 on bg) |
| `--color-text-muted` | `#484848` | secondary text (contrast 9.2:1) |
| `--color-primary` | `#0058A3` | primary actions, links (contrast 7.2:1) |
| `--color-accent` | `#FFDB00` | highlights only, never text on white |
| `--color-danger` | `#CC0008` | destructive actions, errors |
| `--color-success` | `#0A8A00` | confirmations |
| `--space-1..8` | 4, 8, 12, 16, 24, 32, 48, 64 px | spacing scale, nothing off-scale |
| `--radius` | 4px (controls), 8px (cards) | |
| `--font-sans` | system-ui stack | |
| `--text-sm/md/lg/xl` | 14 / 16 / 20 / 28 px | body is 16px minimum |

## Components (one per job)
- **Button**: primary (one per view), secondary, danger (destructive, always confirm). Min target 44x44px.
- **Form field**: visible label above input, helper text, inline error below, never placeholder-as-label.
- **Dialog**: for destructive confirmation only. Focus trapped, Esc closes, focus returns to trigger.
- **Toast**: success/info only. Errors that need action stay inline.
- **Empty state**: what this is, why it's empty, one action.

## Every view has four states
loading (skeleton, no spinners over 1s without text) · empty · error (what happened + what to do) · success.

## Voice and copy
Plain, short, human. Verbs on buttons ("Cancel order", not "Submit"). No blame ("We couldn't..." not "You failed...").
Destructive confirmations say what will happen and whether it can be undone.
