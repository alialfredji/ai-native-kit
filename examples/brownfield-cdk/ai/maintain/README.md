# ai/maintain/ (Stage 6: closing the loop)

A **deterministic** script watches metrics and calls Claude **only** when a band is breached.

```
metrics (CSV / your monitoring API)
   └─> watch.py  rolling 30d baseline, mean/sd, Western Electric rules
         tier 1 (1σ)            log only
         tier 2 (2σ or drift)   claude -p diagnose, READ-ONLY tools
         tier 3 (3σ spike)      adversarial gate → intent.md + draft PR  |  pre-approved runbook  |  report
   └─> on-call triages: fix now / schedule / dismiss  (dismissals tune bands.yaml)
   └─> every fix adds an eval in ai/evals/cases/
```

- `make ai-watch` dry-run on the sample data (CI spike → tier 3, 5xx drift → tier 2, cycle time normal).
- `python3 -m unittest discover -s ai/maintain -p "test_*.py"` unit tests for detection (the script is code: version it, test it).
- Replace `ai/maintain/data/*.csv` with a fetch from your monitoring stack (Datadog, CloudWatch, Prometheus).
- Triggers: `.github/workflows/maintain.yml` (schedule), a monitoring webhook (`repository_dispatch`), or cron.
