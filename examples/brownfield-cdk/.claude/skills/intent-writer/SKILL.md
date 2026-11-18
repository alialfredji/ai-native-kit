---
name: intent-writer
description: Use when someone describes a problem, idea, feature request, complaint or "we should..." and it needs to become an intent.md. Also when asked to capture, log or write up an idea for the backlog. Runs analyst-style questions, then writes intent/NNNN-slug/intent.md from the org template.
---

# Intent writer (Stage 1: Plan)

Goal: turn a raw idea into a committed `intent.md` **in the originator's own words**. No solutions yet.

## Steps
1. Let them describe the problem. Do not propose solutions.
2. Ask analyst questions, max 3 at a time, until each template section is concrete:
   - **Scope**: what is in, what is explicitly out?
   - **Users**: who feels this, how often, how do we know (tickets, data, quotes)?
   - **Constraints**: deadlines, regulatory (GDPR, accessibility), frozen systems, budget.
   - **Success**: what number moves, by how much, by when?
   - **Unknowns**: what would change the answer?
3. Check words against `GLOSSARY.md`. A term that could mean two things becomes an open question
   ("does 'cancel' include the refund?"), not an assumption.
4. Create the file: `./ai/scripts/new-work.sh <slug>` (prints the path), then fill it from `ai/templates/intent.md`.
   - Problem section: quote the originator. Keep their words.
   - Open questions: list every unknown. Do not answer them yourself.
5. Show the file. Ask "what did I get wrong?" Correct misunderstandings.
6. Commit: `git add intent/NNNN-*/intent.md && git commit -m "intent(NNNN): <title>"`.
   Author and timestamp are the record. Status stays `draft` until the product owner sets `accepted`.

## Non-engineers
If the originator is not in a terminal (claude.ai / Cowork), they commit through the version-control
connector. Same file, same path, same template.

## Don't
- Don't write requirements, designs or tasks. That is `spec.md` and `plan.md`.
- Don't set `status: accepted`. Only the product owner does.
