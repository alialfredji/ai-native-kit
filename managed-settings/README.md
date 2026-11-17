# managed-settings/ (platform team, regulated enterprise)

**A starting point to tailor, not a template to copy.** Project `.claude/settings.json` holds team
hooks engineers can see and change via PR. These managed settings are **non-negotiable**: deployed by
IT/MDM or server-managed settings in claude.ai admin, and they override everything.

## Where it goes
| OS | Path |
|---|---|
| macOS | `/Library/Application Support/ClaudeCode/managed-settings.json` |
| Linux / WSL | `/etc/claude-code/managed-settings.json` |
| Windows | `C:\Program Files\ClaudeCode\managed-settings.json` |
Or: claude.ai → Organization settings → Claude Code → Managed settings (server-managed).
Invalid JSON stops Claude Code from starting: validate before rollout.

## What each part does
| Key | Effect |
|---|---|
| `permissions.deny` | no reading `.env*`/`secrets/`, no WebFetch, no curl/wget |
| `permissions.allow` | git and the make targets run without prompts |
| `disableBypassPermissionsMode` + `allowManagedPermissionRulesOnly` | nobody widens permissions locally |
| `sandbox.*` | sandbox required, no unsandboxed fallback, network allowlist, `~/.ssh` and `~/.aws/credentials` unreadable |
| `allowManagedHooksOnly` | only these hooks run (team hooks must be promoted here to count in regulated repos) |
| `disableSideloadFlags`, `strictKnownMarketplaces`, `allowManagedMcpServersOnly` | no side-loaded plugins, marketplaces or MCP servers |
| `requiredMinimumVersion` | outdated clients are blocked |

Also deny the `GITHUB_TOKEN` env var to agent processes (playbook recommendation); check the current
settings reference for the key. Verify every key against the current Claude Code settings docs
before rollout: names evolve.

Note: with `allowManagedHooksOnly: true`, this repo's `.claude/settings.json` hooks stop running.
Either promote them into managed settings or leave this off for non-regulated teams.
