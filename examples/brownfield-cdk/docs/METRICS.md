# Metrics per stage

Leading = moves fast, tells you if the practice is happening. Lagging = tells you if it worked.
`make -f ai/ai.mk ai-metrics` computes the git-derived ones. The rest come from CI, review tooling and the
Claude Code OpenTelemetry export.

| Stage | Leading | Lagging | Source |
|---|---|---|---|
| Plan | time first conversation → committed intent.md | intent survival rate (accepted vs closed); intent.md edits after first spec.md | git (`make -f ai/ai.mk ai-metrics`) |
| Design | intent.md commit → spec.md commit | spec.md commits after first plan.md (requirements rework) | git |
| Build: plan | first-pass merge share; plan approval → merged PR | rework cycles; merged diff still matches plan.md | git + `plan-drift` |
| Build: CLAUDE.md | repeated mistakes CLAUDE.md should have caught | time to first merged PR for new joiners | review findings, git |
| Build: skills | policy approval → skill merge lag | PR findings citing the policy (→ 0) | review comments |
| Build: parallel | concurrent sessions/engineer while review quality holds | changes merged/engineer/week vs rework rate | OTel export |
| Test | first-pass CI success for agent changes; review time/PR | change failure rate | CI |
| Test: evals | eval pass rate over time; incident → permanent eval time | CI-caught vs production regressions | `evals.yml` artifacts |
| Deploy: review | time to first review (minutes); comments resolved without a human touching the branch | defects caught pre-merge vs escaped | GitHub |
| Deploy: gates | wait time per gate decision | gate violations reaching prod, before vs after hooks | hook logs |
| Deploy: CI/CD | pipeline failures triaged without paging | DORA (deploy freq, lead time, change fail rate, MTTR) | CI |
| Maintain | breach → intent.md in triage queue | findings → merged fixes; repeat incidents of same class | `ai/maintain/out`, git |
| Security scans | share of repos on a schedule; finding → patch in PR gate | external/prod vulns vs scan-found; findings per scan trending down | Claude Security export |
