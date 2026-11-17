# evals/

Evals are the AI-native version of stage-gate QA: they test the **agent setup** (CLAUDE.md, skills,
hooks, REVIEW.md), not just the code. A config change that drops the pass rate gets reviewed before merge.

## Format
```json
{ "id": "NNN-slug", "source": "where this came from (task, policy, incident)",
  "prompt": "what a human would ask", "allowedTools": "Read,Edit,Bash(make test)",
  "checks": [{ "name": "tests pass", "cmd": "make test" }] }
```
Checks run with bash inside the worktree the agent worked in. Exit 0 = pass.

## Growing the suite
1. Start with 20-50 **real** recent tasks with accepted outcomes (these 4 are seeds).
2. Each check is deterministic: tests pass, lint clean, behavior unchanged, policy followed.
3. **Every production incident becomes a permanent regression eval**, written by the owning team.
4. Every fixed vulnerability class from Claude Security scans gets one too.

## Run
`make eval` (all), `EVAL_FILTER=003 make eval` (one). Results: `out/evals/`.
Evals run against **committed** HEAD: commit config changes before evaluating them.
