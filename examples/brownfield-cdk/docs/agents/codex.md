# Codex adapter

Codex reads `AGENTS.md` natively, so the canonical file needs no copy.

What Codex does **not** get from this kit automatically:
- **Hooks**: Claude Code hooks in `.claude/` do not run in Codex. Git hooks (`.githooks/`) and CI still enforce
  protected paths, secrets, plan drift and verification. Configure Codex sandbox/approval settings per its docs.
- **Skills**: the procedures in `.claude/skills/*/SKILL.md` are plain markdown. Point Codex at them from
  AGENTS.md or install them where your Codex version loads skills. Verify discovery with a fresh session:
  ask it "which skills apply to reviewing an API change?" and check it names `secure-api-review`.
- **Slash commands**: use the prompt patterns in `.claude/commands/*.md` as task prompts.

Check with `make ai-doctor` (reports `codex: reads AGENTS.md natively`) and run the core evals with your
Codex non-interactive mode if you want parity evidence.
