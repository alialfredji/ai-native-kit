// Supply-chain check: every third-party GitHub Action must be pinned to a full commit SHA.
// A tag (v4) can be moved to malicious code; a SHA cannot. Keep the tag in a trailing comment.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../../.github/workflows/', import.meta.url));
const problems = [];
for (const f of readdirSync(dir).filter((n) => /\.ya?ml$/.test(n))) {
  readFileSync(join(dir, f), 'utf8').split('\n').forEach((line, i) => {
    const m = line.match(/^\s*-?\s*uses:\s*([^\s#]+)/);
    if (!m || m[1].startsWith('./')) return;
    if (!/@[0-9a-f]{40}$/.test(m[1])) problems.push(`${f}:${i + 1}: ${m[1]} is not pinned to a commit SHA`);
  });
}
if (problems.length) {
  process.stderr.write(`actions-pinned FAILED\n${problems.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('actions-pinned ok\n');
