# Architecture decision records

Small records of significant decisions: context, decision, alternatives, consequences, when to reconsider.
Not for every variable name. Superseded records stay, with a link to the replacement.
New one: copy `templates/adr.md` to `docs/adr/NNNN-slug.md`. Plans and specs link the ADRs they rely on.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-record-decisions-in-repo.md) | Record decisions as ADRs in the repo | accepted |
| [0002](0002-auth-at-the-gateway.md) | Authentication happens at the API gateway | accepted |
| [0003](0003-zero-runtime-dependencies.md) | Zero runtime dependencies in the sample service | accepted |
| [0004](0004-agents-cannot-edit-guardrails.md) | Agents cannot edit their own guardrails | accepted |
