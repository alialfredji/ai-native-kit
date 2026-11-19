#!/usr/bin/env node
// ai-native: install the AI-native kit into a new or existing project.
//
//   ai-native init <dir> [--name x] [--profile service] [--mode greenfield|brownfield]
//                        [--stack node[,playwright]] [--agents claude,codex,cursor,copilot]
//                        [--ci github|none] [--factory] [--dry-run] [--force]
//   ai-native list                       profiles, stacks, agents, modes
//   ai-native doctor <dir>               run the project's own doctor
//
// Rules: kit-owned machinery lives in ai/ and .claude/ (upgradeable). Project knowledge lives in AGENTS.md,
// GLOSSARY.md, docs/ (yours). Brownfield never overwrites: conflicts go to .ai-native/incoming/.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync, chmodSync, appendFileSync } from 'node:fs';
import { join, dirname, relative, basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const KIT = resolve(fileURLToPath(new URL('../kit', import.meta.url)));
const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const AGENTS = ['claude', 'codex', 'cursor', 'copilot'];
const list = (d) => readdirSync(join(KIT, d)).map((f) => f.replace(/\.json$/, ''));

function walk(dir, base = dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (n === 'store' || n === '__pycache__' || n === 'out') continue;
    statSync(p).isDirectory() ? walk(p, base, acc) : acc.push(relative(base, p));
  }
  return acc;
}

function parseArgs(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) o[k] = true;
      else (o[k] = next), i++;
    } else o._.push(a);
  }
  return o;
}

function readManifest(target) {
  const f = join(target, '.ai-native/manifest.json');
  try {
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
  } catch {
    return null;
  }
}

export function plan(opts) {
  const target = resolve(opts.dir);
  const profile = JSON.parse(readFileSync(join(KIT, 'profiles', `${opts.profile}.json`), 'utf8'));
  const stacks = opts.stacks.map((s) => JSON.parse(readFileSync(join(KIT, 'stacks', s, 'stack.json'), 'utf8')));
  const mode = JSON.parse(readFileSync(join(KIT, 'modes', opts.mode, 'mode.json'), 'utf8'));
  const has = (a) => opts.agents.includes(a);
  const inc = profile.include;
  const existingMakefile = existsSync(join(target, 'Makefile'));
  const prev = readManifest(target);
  const ownMakefile = !existingMakefile || Boolean(prev?.files?.Makefile) || (opts.mode === 'greenfield' && opts.force);
  const mk = ownMakefile ? 'make ' : 'make -f ai/ai.mk ';
  const cmd = ownMakefile
    ? { VERIFY: 'make verify', BUILD: 'make build', TEST: 'make test', ITEST: 'make itest', LINT: 'make lint', CLASSIFY: 'make ai-classify', STATUS: 'make status' }
    : { VERIFY: 'make -f ai/ai.mk ai-verify', BUILD: 'make -f ai/ai.mk ai-build', TEST: 'make -f ai/ai.mk ai-test', ITEST: 'make -f ai/ai.mk ai-itest', LINT: 'make -f ai/ai.mk ai-lint', CLASSIFY: 'make -f ai/ai.mk ai-classify', STATUS: 'make -f ai/ai.mk ai-status' };

  const claudeDir = join(KIT, 'adapters/claude/.claude');
  const commands = has('claude') ? [...readdirSync(join(claudeDir, 'commands')), ...readdirSync(join(KIT, 'modes', opts.mode, 'claude/commands'))].map((f) => '/' + f.replace('.md', '')).sort() : [];
  const skills = has('claude') ? readdirSync(join(claudeDir, 'skills')).sort() : [];
  const subagents = has('claude') ? readdirSync(join(claudeDir, 'agents')).map((f) => f.replace('.md', '')).sort() : [];
  const mcp = Object.assign({}, ...stacks.map((s) => s.mcp ?? {}));
  const mcpTable = Object.keys(mcp).length
    ? '| Server | Use for |\n|---|---|\n' + Object.keys(mcp).map((k) => `| ${k} | ${k === 'playwright' ? 'headless browser: navigate, click, screenshot (UI loop at 390px/1280px)' : 'see its docs'} |`).join('\n')
    : 'None configured. Add a stack like `playwright`, or servers your team approves, to `.mcp.json`.';

  const vars = {
    PROJECT_NAME: opts.name,
    PROFILE: profile.name,
    PROFILE_FOCUS: profile.focus,
    MODE: opts.mode,
    STACKS: opts.stacks.join(', ') || 'none',
    ...Object.fromEntries(Object.entries(cmd).map(([k, v]) => [`CMD_${k}`, v])),
    STACK_NOTES: stacks.map((s) => s.notes).filter(Boolean).join('\n'),
    STACK_TOOLS: stacks.map((s) => s.tools).filter(Boolean).join('\n'),
    ARCHITECTURE: stacks.map((s) => s.architecture).filter(Boolean)[0] ?? 'TODO(profile): entry points, main modules, where business rules live.',
    PROFILE_CHECKS:
      `Focus: ${profile.focus}. Go deeper when ${profile.escalate_when}.\n\n| Tier | Extra checks for a ${profile.name} |\n|---|---|\n` +
      Object.entries(profile.checks).map(([t, c]) => `| ${t} | ${c.join('; ')} |`).join('\n'),
    COMMANDS: commands.length ? commands.map((c) => '`' + c + '`').join(' ') : 'n/a (Claude adapter not installed)',
    SKILLS: skills.length ? skills.join(' · ') : 'n/a',
    AGENTS_LIST: subagents.length ? subagents.join(' · ') : 'n/a',
    MCP_TABLE: mcpTable,
  };
  const render = (text) => {
    let t = text.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
    if (!ownMakefile) t = t.replaceAll('make ai-', 'make -f ai/ai.mk ai-').replaceAll('make -s ai-', 'make -s -f ai/ai.mk ai-');
    t = t.replaceAll('`make verify`', '`' + cmd.VERIFY + '`').replaceAll('make verify 2>&1', cmd.VERIFY + ' 2>&1').replaceAll('run: make verify', 'run: ' + cmd.VERIFY);
    return t;
  };

  const files = []; // { dest, content, exec, owner }
  const add = (dest, content, owner = 'kit', exec = false) => files.push({ dest, content, owner, exec: exec || /\.(sh)$/.test(dest) || dest.startsWith('.githooks/') || dest.startsWith('.claude/hooks/') });
  const copyTree = (srcDir, destPrefix, owner, filter = () => true, doRender = false) => {
    for (const rel of walk(srcDir)) {
      if (!filter(rel)) continue;
      const text = readFileSync(join(srcDir, rel), 'utf8');
      const dest = join(destPrefix, rel.replace(/\.tmpl$/, ''));
      add(dest, doRender || rel.endsWith('.tmpl') ? render(text) : text, owner);
    }
  };

  // core machinery
  copyTree(join(KIT, 'core/ai'), 'ai', 'kit', (r) => (inc.maintain || !r.startsWith('maintain/')) && !r.startsWith('policy/'), false);
  copyTree(join(KIT, 'core/.githooks'), '.githooks', 'kit');
  // policy (kit-seeded, project-tuned)
  const routing = JSON.parse(readFileSync(join(KIT, 'core/ai/policy/risk-routing.json'), 'utf8'));
  routing.triggers.push(...(profile.triggers ?? []));
  if (profile.default_tier) routing.default_tier = profile.default_tier;
  routing.profile = profile.name;
  add('ai/policy/risk-routing.json', JSON.stringify(routing, null, 2) + '\n', 'project');
  add('ai/policy/boundaries.json', readFileSync(join(KIT, 'core/ai/policy/boundaries.json'), 'utf8').replace(/"rules": \[[\s\S]*?\]/, opts.mode === 'brownfield' ? '"rules": []' : '$&'), 'project');
  const guardrails = readFileSync(join(KIT, 'core/ai/policy/guardrail-paths.txt'), 'utf8');
  add('ai/policy/guardrail-paths.txt', guardrails, 'project');
  const protectedPaths = [...new Set(stacks.flatMap((s) => s.protected ?? []))];
  add('ai/policy/protected-paths.txt', readFileSync(join(KIT, 'core/ai/policy/protected-paths.txt'), 'utf8').replace('# {{PROTECTED_PATHS}}', protectedPaths.join('\n')), 'project');
  add('ai/stack.mk', `# ai/stack.mk: your stack commands (${opts.stacks.join(', ') || 'none'}). Edit freely.\n` + opts.stacks.map((s) => readFileSync(join(KIT, 'stacks', s, 'stack.mk'), 'utf8')).join('\n'), 'project');
  add(
    'ai/config.json',
    JSON.stringify(
      {
        kit_version: VERSION,
        project: opts.name,
        profile: profile.name,
        mode: opts.mode,
        stacks: opts.stacks,
        agents: opts.agents,
        verify_cmd: ownMakefile ? 'make -s verify' : 'make -s -f ai/ai.mk ai-verify',
        check_file_cmd: ownMakefile ? 'make -s ai-check-file FILE={file}' : 'make -s -f ai/ai.mk ai-check-file FILE={file}',
        code_dirs: '^(src|test|tests|lib|app|packages|infra|cdk|bin)/',
      },
      null,
      2,
    ) + '\n',
    'project',
  );

  // project knowledge (yours)
  copyTree(join(KIT, 'core/root'), '.', 'project', (r) => r !== 'gitignore.append');
  copyTree(join(KIT, 'core/docs'), 'docs', 'project', (r) => (inc.design || !r.startsWith('design/')) && (inc.compliance || r !== 'policies/compliance.md'), true);

  // adapters
  if (has('claude')) {
    const settings = JSON.parse(readFileSync(join(claudeDir, 'settings.json'), 'utf8'));
    for (const g of guardrails.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))) {
      settings.permissions.deny.push(`Edit(./${g})`, `Write(./${g})`);
    }
    delete settings.permissions.$comment;
    if (!ownMakefile) settings.permissions.allow = settings.permissions.allow.map((a) => a.replace('Bash(make ai-', 'Bash(make -f ai/ai.mk ai-'));
    copyTree(claudeDir, '.claude', 'kit', (r) => r !== 'settings.json', true);
    add('.claude/settings.json', JSON.stringify(settings, null, 2) + '\n', 'kit');
    copyTree(join(KIT, 'modes', opts.mode, 'claude/commands'), '.claude/commands', 'kit', () => true, true);
    add('CLAUDE.md', render(readFileSync(join(KIT, 'adapters/claude/CLAUDE.md.tmpl'), 'utf8')), 'project');
    if (Object.keys(mcp).length) add('.mcp.json', JSON.stringify({ mcpServers: mcp }, null, 2) + '\n', 'project');
  }
  if (has('cursor')) copyTree(join(KIT, 'adapters/cursor'), '.', 'kit');
  if (has('copilot')) copyTree(join(KIT, 'adapters/copilot'), '.', 'kit');
  if (has('codex')) add('docs/agents/codex.md', readFileSync(join(KIT, 'adapters/codex/README.md'), 'utf8'), 'project');

  // CI
  if (opts.ci === 'github') {
    const wf = join(KIT, 'ci/github/workflows');
    for (const f of readdirSync(wf)) {
      if (['claude-review.yml', 'evals.yml', 'spec-from-intent.yml'].includes(f) && !has('claude')) continue;
      if (f === 'maintain.yml' && !inc.maintain) continue;
      if (f === 'deploy.yml' && !inc.deploy) continue;
      add(`.github/workflows/${f}`, render(readFileSync(join(wf, f), 'utf8')), 'kit');
    }
    add('.github/CODEOWNERS', render(readFileSync(join(KIT, 'ci/github/CODEOWNERS.tmpl'), 'utf8')), 'project');
    add('.github/pull_request_template.md', readFileSync(join(KIT, 'ci/github/pull_request_template.md'), 'utf8'), 'project');
  }
  if (opts.factory) {
    copyTree(join(KIT, 'factory/ai'), 'ai', 'kit');
    if (opts.ci === 'github') copyTree(join(KIT, 'factory/.github'), '.github', 'kit');
  }
  if (inc.managed_settings) copyTree(join(KIT, 'regulated/managed-settings'), 'managed-settings', 'project');

  // Makefile
  if (ownMakefile) {
    add(
      'Makefile',
      [
        '# Project Makefile. Kit targets come from ai/ai.mk; stack commands from ai/stack.mk.',
        'include ai/ai.mk',
        '',
        '.PHONY: setup build test itest e2e lint policy verify status',
        'setup: ai-setup ## install git hooks',
        'build: ai-build',
        'test: ai-test',
        'itest: ai-itest',
        'e2e: ai-e2e',
        'lint: ai-lint',
        'policy: ai-policy',
        'verify: ai-verify ## everything; required before "done"',
        'status: ai-status',
        'help: ai-help',
        '',
      ].join('\n'),
      'project',
    );
  }
  return { target, files, profile, stacks, mode, ownMakefile, prev, gitignore: readFileSync(join(KIT, 'core/root/gitignore.append'), 'utf8') };
}

export function apply(p, opts) {
  const report = { written: [], skipped: [], incoming: [] };
  const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
  const { dir, force, 'dry-run': dry, ...kept } = opts;
  const manifest = { kit_version: VERSION, options: kept, files: {} };
  for (const f of p.files) {
    const dest = join(p.target, f.dest);
    let out = dest;
    if (existsSync(dest)) {
      const same = readFileSync(dest, 'utf8') === f.content;
      if (same) {
        report.skipped.push(f.dest);
        manifest.files[f.dest] = { owner: f.owner, sha: sha(f.content) };
        continue;
      }
      const prevSha = p.prev?.files?.[f.dest]?.sha;
      const untouchedSinceInstall = prevSha && prevSha === sha(readFileSync(dest, 'utf8'));
      const overwrite = (p.mode.overwrite && opts.force && f.owner === 'kit') || (untouchedSinceInstall && f.owner === 'kit');
      if (!overwrite) {
        out = join(p.target, '.ai-native/incoming', f.dest);
        report.incoming.push(f.dest);
        if (p.prev?.files?.[f.dest]) manifest.files[f.dest] = p.prev.files[f.dest];
      }
    }
    if (!opts['dry-run']) {
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, f.content);
      if (f.exec) chmodSync(out, 0o755);
    }
    if (out === dest) {
      report.written.push(f.dest);
      manifest.files[f.dest] = { owner: f.owner, sha: sha(f.content) };
    }
  }
  if (!opts['dry-run']) {
    const gi = join(p.target, '.gitignore');
    const cur = existsSync(gi) ? readFileSync(gi, 'utf8') : '';
    if (!cur.includes('# ai-native-kit')) appendFileSync(gi, p.gitignore);
    mkdirSync(join(p.target, '.ai-native'), { recursive: true });
    writeFileSync(join(p.target, '.ai-native/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  }
  return report;
}

function usage(code = 1) {
  process.stderr.write(
    `ai-native ${VERSION}\n` +
      'usage:\n  ai-native init <dir> [--name x] [--profile ' + list('profiles').join('|') + ']\n' +
      '                       [--mode greenfield|brownfield] [--stack ' + list('stacks').join(',') + ']\n' +
      '                       [--agents ' + AGENTS.join(',') + '] [--ci github|none] [--factory] [--dry-run] [--force]\n' +
      '  ai-native list\n  ai-native doctor <dir>\n',
  );
  process.exit(code);
}

function main() {
  const a = parseArgs(process.argv.slice(2));
  const [cmd, dir] = a._;
  if (cmd === 'list') {
    for (const p of list('profiles')) {
      const j = JSON.parse(readFileSync(join(KIT, 'profiles', p + '.json'), 'utf8'));
      process.stdout.write(`profile  ${p.padEnd(11)} ${j.focus}\n`);
    }
    for (const s of list('stacks')) process.stdout.write(`stack    ${s.padEnd(11)} ${JSON.parse(readFileSync(join(KIT, 'stacks', s, 'stack.json'), 'utf8')).description}\n`);
    for (const m of list('modes')) process.stdout.write(`mode     ${m.padEnd(11)} ${JSON.parse(readFileSync(join(KIT, 'modes', m, 'mode.json'), 'utf8')).description}\n`);
    process.stdout.write(`agents   ${AGENTS.join(', ')}\n`);
    return;
  }
  if (cmd === 'doctor') {
    if (!dir) usage();
    const r = spawnSync(process.execPath, [join(resolve(dir), 'ai/scripts/doctor.mjs')], { stdio: 'inherit' });
    process.exit(r.status ?? 1);
  }
  if (cmd !== 'init' || !dir) usage();
  const target = resolve(dir);
  // A folder with only a README/LICENSE/.gitignore is still a new project.
  const TRIVIAL = /^(\.git|\.gitignore|\.gitattributes|\.editorconfig|README(\..*)?|LICENSE(\..*)?)$/i;
  const looksExisting = existsSync(target) && readdirSync(target).some((n) => !TRIVIAL.test(n));
  const prev = readManifest(target)?.options ?? {};
  const opts = {
    dir,
    name: a.name ?? prev.name ?? basename(target),
    profile: a.profile ?? prev.profile ?? 'service',
    mode: a.mode ?? prev.mode ?? (looksExisting ? 'brownfield' : 'greenfield'),
    stacks: a.stack ? String(a.stack).split(',').filter(Boolean) : prev.stacks ?? ['node'],
    agents: a.agents ? String(a.agents).split(',').filter(Boolean) : prev.agents ?? ['claude'],
    ci: a.ci ?? prev.ci ?? 'github',
    factory: Boolean(a.factory ?? prev.factory),
    force: Boolean(a.force),
    'dry-run': Boolean(a['dry-run']),
  };
  if (!list('profiles').includes(opts.profile)) usage();
  for (const s of opts.stacks) if (!list('stacks').includes(s)) usage();
  for (const g of opts.agents) if (!AGENTS.includes(g)) usage();
  if (opts.mode === 'greenfield' && looksExisting && !opts.force && !readManifest(target)) {
    process.stderr.write(`${target} is not empty: use --mode brownfield (never overwrites) or --force.\n`);
    process.exit(1);
  }
  mkdirSync(target, { recursive: true });
  const p = plan(opts);
  const r = apply(p, opts);
  process.stdout.write(
    `\nai-native ${VERSION} → ${target}${opts['dry-run'] ? ' (dry run)' : ''}\n` +
      `profile=${opts.profile} mode=${opts.mode} stack=${opts.stacks.join(',')} agents=${opts.agents.join(',')} ci=${opts.ci}${opts.factory ? ' factory' : ''}\n` +
      `written ${r.written.length}, unchanged ${r.skipped.length}, conflicts ${r.incoming.length}${r.incoming.length ? ' (see .ai-native/incoming/, merge by hand or with /onboard)' : ''}\n\n` +
      'Next:\n' +
      `  cd ${dir}\n` +
      `  ${p.ownMakefile ? 'make setup' : 'make -f ai/ai.mk ai-setup'}\n` +
      `  edit ai/stack.mk so build/test/lint are real, then ${p.ownMakefile ? 'make verify' : 'make -f ai/ai.mk ai-verify'}\n` +
      `  claude, then ${opts.mode === 'greenfield' ? '/bootstrap <what you are building>' : '/onboard'}\n` +
      `  ${p.ownMakefile ? 'make ai-doctor' : 'make -f ai/ai.mk ai-doctor'}\n`,
  );
}

const isMain = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1] || ''); } catch { return false; } };
if (isMain()) main();
