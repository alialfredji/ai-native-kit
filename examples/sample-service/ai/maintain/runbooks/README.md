# Runbooks

Pre-approved, single-command actions the maintain loop may trigger at tier 3.
A runbook is added only with an intent.md, release-manager sign-off, and a staging rehearsal.

| Runbook | Trigger | Gate |
|---|---|---|
| `rollback-deploy.sh` | `http_5xx_rate` 3σ within 2h of a deploy | adversarial gate CONTINUE; production needs `RELEASE_APPROVAL` |

Rehearse: `make rollback env=staging` on a schedule (see `.github/workflows/deploy.yml`).
