# ai-native-kit

A CLI that installs an AI-native development process into any repo, new or existing, so coding agents and people can work in it safely.

- For teams and solo builders who use coding agents (Claude Code, Codex, Cursor, Copilot) on real projects.
- Sizes the process by risk: small changes stay light, risky ones need sign-off.
- Adds guardrails agents cannot edit, and one `AGENTS.md` shared by every agent.

It grew out of [ai-native-sdlc](https://github.com/alialfredji/ai-native-sdlc), which implements Anthropic's
[AI-native SDLC playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook). See [docs/COMPARISON.md](docs/COMPARISON.md).

## Quick start

Needs Node 20+ and git. Python 3.8+ only for the maintain loop. Claude Code for the agent parts.

```bash
git clone https://github.com/alialfredji/ai-native-kit && cd ai-native-kit
node bin/ai-native.mjs list                                   # profiles, stacks, modes, agents

# New project
node bin/ai-native.mjs init ../my-app --profile service --stack node,playwright --agents claude,codex
cd ../my-app && git init && make setup && claude              # then: /bootstrap <what you're building>

# Existing project (never overwrites anything; conflicts parked in .ai-native/incoming/)
node bin/ai-native.mjs init ../orders-infra --mode brownfield --stack aws-cdk --agents claude,codex
cd ../orders-infra && make -f ai/ai.mk ai-setup && claude     # then: /onboard

make ai-doctor        # "can an agent thrive here?" (in the target project)
```

Re-running `init` on an installed project upgrades it.
Kit files you didn't change are updated. Ones you changed are parked for review.

## Usage

`init` options:
- `--profile`: script, website, service, automation, mobile or regulated.
- `--mode`: greenfield (`/bootstrap`) or brownfield (`/onboard`, never overwrites).
- `--stack`: node, python, aws-cdk, playwright.
- `--agents`: claude, codex, cursor, copilot. Each gets a thin adapter that points to `AGENTS.md`.
- `--factory`: optional unattended controller (tier A only, draft PRs).

In an installed project:
- `make verify`, `make status`, `make ai-classify` (risk tier A, B or C), `make ai-doctor`.
- Slash commands like `/onboard`, `/brief`, `/spec`, `/plan`, `/build`, `/verify`, `/review`.
- Onboarding: the agent proposes facts about your project, the team accepts or rejects them in a review page, and only accepted facts are enforced.

Try the review page: open `examples/sample-service/onboarding/review.html` in a browser.

## Docs

- [Reference](docs/REFERENCE.md): onboarding flow, tests and scenarios, the loop by risk tier, all commands, guardrails, repo layout, limits.
- [Comparison with ai-native-sdlc](docs/COMPARISON.md)
- [Sources](docs/SOURCES.md)
- [Changelog](CHANGELOG.md)

## Develop the kit

```bash
make test        # installer, scripts, example verify, factory drills, watcher
make examples    # regenerate examples/
```

Status: v0.4. Every deterministic part is tested. Real agent quality is not measured yet. See [limits](docs/REFERENCE.md#status-and-limits).
