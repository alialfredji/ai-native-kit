#!/usr/bin/env node
// PreToolUse(Edit|Write|MultiEdit): keep credentials out of diffs and secret files out of reach.
import { input, relPath, block, newContent } from './lib.mjs';

const { tool_input: ti = {} } = input();
const file = relPath(ti.file_path);

if (/(^|\/)\.env($|\.)|^secrets\//.test(file)) {
  block(`writing ${file} is not allowed.`, 'secrets live in the secret manager; ask a human to set them.');
}

const PATTERNS = [
  [/AKIA[0-9A-Z]{16}/, 'AWS access key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}/, 'GitHub token'],
  [/sk-ant-[A-Za-z0-9-]{20,}/, 'Anthropic API key'],
  [/xox[abp]-[A-Za-z0-9-]{10,}/, 'Slack token'],
  [/(password|passwd|secret|api_?key|token)\s*[:=]\s*["'][^"'\s]{8,}["']/i, 'hardcoded secret'],
];

const text = newContent(ti);
for (const [re, what] of PATTERNS) {
  if (re.test(text)) block(`${what} detected in edit to ${file}.`, 'read it from env/secret manager (process.env.X) and never commit the value.');
}
process.exit(0);
