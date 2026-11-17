# Source of truth per artifact

Pick one of three setups **per artifact** and record it in the artifact's frontmatter `source_of_truth`.

| Setup | How | When |
|---|---|---|
| **Repo is authoritative** | intent/spec/plan live only in git. Jira etc. get a link at most | Greenfield, eng-led teams. Default here |
| **Legacy tool is authoritative** | Jira / ServiceNow / requirements tool holds the record. Claude writes back through an MCP connector after each stage | Regulated change management already lives there |
| **Linked** | Both exist, joined by record id + commit SHA (minimum) | Easiest start; leaves two sources of truth, so plan to converge |

## Linking convention
- Frontmatter: `source_of_truth: jira:ORD-123`.
- Commit trailer: `Work: 0002` and `Refs: ORD-123`.
- PR template: record id + head SHA.

## Non-engineers
POs, designers and support leads commit intent.md through a version-control connector in claude.ai
or Cowork, not git directly. Same template, same path, author and timestamp still recorded.

## Single product vs many repos
- One product: `intent/` folder in the product repo (this repo).
- Intent spans many repos: a dedicated intent repo; each code repo's plan.md links back to it.
