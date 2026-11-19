// "Can an agent thrive here?" Checks the project the way a fresh agent would experience it.
// Exit 1 on any FAIL. WARNs are worth fixing but don't block.
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './lib/artifacts.mjs';
import { loadConfig } from './lib/config.mjs';

const cfg = loadConfig(ROOT);
const results = [];
const ok = (m) => results.push(['ok', m]);
const warn = (m) => results.push(['WARN', m]);
const fail = (m) => results.push(['FAIL', m]);
const has = (p) => existsSync(join(ROOT, p));
const read = (p) => (has(p) ? readFileSync(join(ROOT, p), 'utf8') : '');

// 1. One canonical instruction file, short, with real commands.
if (!has('AGENTS.md')) fail('AGENTS.md missing: the canonical instructions every agent reads');
else {
  const lines = read('AGENTS.md').split('\n').length;
  lines > 150 ? warn(`AGENTS.md is ${lines} lines: keep always-loaded context short, link the rest`) : ok(`AGENTS.md (${lines} lines)`);
  if (/\{\{[A-Z_]+\}\}/.test(read('AGENTS.md'))) fail('AGENTS.md has unrendered {{PLACEHOLDERS}}');
}
// 2. Adapters point at AGENTS.md instead of copying it (no drift).
const adapters = {
  claude: ['CLAUDE.md', /@AGENTS\.md/],
  cursor: ['.cursor/rules/agents.mdc', /AGENTS\.md/],
  copilot: ['.github/copilot-instructions.md', /AGENTS\.md/],
};
for (const a of cfg.agents) {
  if (a === 'codex') {
    ok('codex: reads AGENTS.md natively');
    continue;
  }
  const [file, re] = adapters[a] ?? [];
  if (!file) continue;
  const incoming = has(`.ai-native/incoming/${file}`) ? ` (kit version waiting in .ai-native/incoming/${file}: merge the true parts of yours into AGENTS.md, then use it)` : '';
  if (!has(file)) fail(`${a}: ${file} missing`);
  else if (!re.test(read(file))) fail(`${a}: ${file} does not point to AGENTS.md (copies drift)${incoming}`);
  else ok(`${a}: ${file} points to AGENTS.md`);
}
// 3. Project knowledge exists and is filled in.
for (const p of ['docs/PROJECT-PROFILE.md', 'GLOSSARY.md', 'REVIEW.md', 'docs/TOOLS.md', 'docs/adr']) has(p) ? ok(p) : fail(`${p} missing`);
if (/TODO\(profile\)/.test(read('docs/PROJECT-PROFILE.md'))) warn('docs/PROJECT-PROFILE.md still has TODO(profile) markers: run /bootstrap or /onboard');
// 4. Guardrails: lists exist, hooks executable, policy files present.
for (const p of ['ai/policy/guardrail-paths.txt', 'ai/policy/protected-paths.txt', 'ai/policy/risk-routing.json']) has(p) ? ok(p) : fail(`${p} missing`);
if (cfg.agents.includes('claude')) {
  if (!has('.claude/settings.json')) fail('.claude/settings.json missing');
  else {
    const s = JSON.parse(read('.claude/settings.json'));
    const events = Object.keys(s.hooks ?? {});
    for (const e of ['PreToolUse', 'Stop']) events.includes(e) ? ok(`claude hook ${e} wired`) : fail(`claude hook ${e} not wired`);
  }
  if (has('.claude/hooks')) {
    for (const f of readdirSync(join(ROOT, '.claude/hooks')).filter((n) => n.endsWith('.mjs') && n !== 'lib.mjs')) {
      if (!(statSync(join(ROOT, '.claude/hooks', f)).mode & 0o111)) warn(`.claude/hooks/${f} not executable (run make setup)`);
    }
  }
}
// 5. Commands actually resolve.
const verifyDry = spawnSync('bash', ['-c', `${cfg.verify_cmd.replace(/^make /, 'make -n ')}`], { cwd: ROOT, encoding: 'utf8' });
verifyDry.status === 0 ? ok(`verify command resolves: ${cfg.verify_cmd}`) : fail(`verify command does not resolve: ${cfg.verify_cmd}`);
// 6. Git hooks installed.
try {
  const hp = execFileSync('git', ['config', 'core.hooksPath'], { cwd: ROOT, encoding: 'utf8' }).trim();
  hp === '.githooks' ? ok('git hooks installed') : warn(`core.hooksPath is "${hp}", expected .githooks (make setup)`);
} catch {
  warn('git hooks not installed (make setup)');
}
// 7. CI: actions pinned.
if (has('.github/workflows')) {
  const r = spawnSync(process.execPath, [join(ROOT, 'ai/scripts/check-actions-pinned.mjs')], { encoding: 'utf8' });
  r.status === 0 ? ok('CI actions pinned to SHAs') : fail('CI actions not pinned:\n' + r.stderr);
} else warn('no .github/workflows: CI gates missing (add --ci github)');
// 8. Tools inventory mentions MCP servers that exist.
if (has('.mcp.json')) {
  const servers = Object.keys(JSON.parse(read('.mcp.json')).mcpServers ?? {});
  const tools = read('docs/TOOLS.md');
  for (const s of servers) tools.includes(s) ? ok(`MCP ${s} documented in TOOLS.md`) : warn(`MCP ${s} not in docs/TOOLS.md: agents won't know when to use it`);
}

// 9. Onboarding: has the team confirmed what the agent learned about this project?
{
  const r = spawnSync(process.execPath, [join(ROOT, 'ai/scripts/onboarding.mjs'), 'status', '--json'], { encoding: 'utf8' });
  try {
    const s = JSON.parse(r.stdout);
    if (s.problems?.length) fail(`onboarding inconsistent: ${s.problems.join('; ')}`);
    else if (s.phase === 'confirmed') ok(`onboarding confirmed${s.profile_todos ? ` (${s.profile_todos} TODO(profile) left with owners)` : ''}`);
    else warn(`onboarding ${s.phase}: next, ${s.next}`);
  } catch {
    warn('onboarding status unavailable');
  }
}

for (const [level, msg] of results) process.stdout.write(`${level.padEnd(4)} ${msg}\n`);
const fails = results.filter((r) => r[0] === 'FAIL').length;
const warns = results.filter((r) => r[0] === 'WARN').length;
process.stdout.write(`\ndoctor: ${fails} fail, ${warns} warn (profile=${cfg.profile} mode=${cfg.mode} agents=${cfg.agents.join(',')})\n`);
process.exit(fails ? 1 : 0);
