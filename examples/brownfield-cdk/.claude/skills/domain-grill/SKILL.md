---
name: domain-grill
description: Use when requirements use words that could mean two things, before specifying a feature, when people or agents disagree about what something means, or to build or update GLOSSARY.md, invariants and ADRs.
---

# Domain grill: align on meaning before building

1. Read the relevant flow and code first. Collect words that **change behaviour** (not every noun).
2. For each, show the ambiguous case: two plausible meanings and the scenario where they diverge
   ("approved": a boolean, or approval of revision 7 only?).
3. Ask the owner **one consequential question at a time**. Explain why it matters. Suggest a reasonable answer.
4. Record agreed terms in GLOSSARY.md: definition, example, counterexample, owner. Test each against one awkward case.
5. Write invariants separately from labels ("the published revision equals the approved revision"), each falsifiable.
6. Unresolved terms go under "Open terms" with the question and owner. They block dependent work.
7. A consequential architecture choice gets an ADR (`ai/templates/adr.md`). Not every name.
8. Stop before implementation. Finish with: terms added, invariants, open questions, ADRs proposed.
