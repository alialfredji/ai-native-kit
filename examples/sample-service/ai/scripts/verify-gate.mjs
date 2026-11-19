// Unforgeable "done" gate, used by the Stop hook.
// The agent never writes the verification record: the hook RUNS `make verify` itself
// whenever the code tree changed since the last hook-run pass, and only then records it.
// Agents cannot edit .claude/state (guardrail) and cannot fake a pass by writing a timestamp.
//   node scripts/verify-gate.mjs hash     print the tree hash
//   node scripts/verify-gate.mjs check    exit 0 if verified for the current tree, else run verify
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadConfig } from './lib/config.mjs';
import { isMain } from './lib/main.mjs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const STATE = join(ROOT, '.claude/state/verified.json');
// Everything tracked or new, except prose and work-item docs (they don't change behaviour).
const IGNORE = /(\.md$|^docs\/|^intent\/|^\.claude\/state\/)/;

export function treeHash() {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20 })
    .split('\n')
    .filter((f) => f && !IGNORE.test(f))
    .sort();
  const h = createHash('sha256');
  for (const f of files) {
    h.update(f + '\0');
    if (existsSync(join(ROOT, f))) h.update(readFileSync(join(ROOT, f)));
  }
  return h.digest('hex');
}

function main() {
  const mode = process.argv[2];
  const hash = treeHash();
  if (mode === 'hash') return process.stdout.write(hash + '\n');
  if (mode !== 'check') {
    process.stderr.write('usage: verify-gate.mjs hash|check\n');
    process.exit(1);
  }
  const last = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
  if (last.hash === hash) process.exit(0);

  const { verify_cmd } = loadConfig(ROOT);
  const run = spawnSync('bash', ['-c', verify_cmd], { cwd: ROOT, encoding: 'utf8', timeout: 170_000 });
  const out = (run.stdout || '') + (run.stderr || '');
  if (run.status === 0) {
    mkdirSync(join(ROOT, '.claude/state'), { recursive: true });
    writeFileSync(STATE, JSON.stringify({ hash, at: new Date().toISOString() }) + '\n');
    process.exit(0);
  }
  process.stderr.write(
    `Not done: \`${verify_cmd}\` fails on the current code (the gate ran it for you).\n` +
      `Fix it, run it yourself, and show the passing output in your final message.\n` +
      `--- last 25 lines ---\n${out.split('\n').slice(-25).join('\n')}\n`,
  );
  process.exit(2);
}

if (isMain(import.meta.url)) main();
