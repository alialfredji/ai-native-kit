// ai/config.json: written by `ai-native init`, read by hooks and scripts. Yours to edit.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const DEFAULTS = {
  verify_cmd: 'make -s verify',
  check_file_cmd: 'make -s ai-check-file FILE={file}',
  profile: 'service',
  mode: 'greenfield',
  stacks: [],
  agents: ['claude'],
  code_dirs: '^(src|test|tests|lib|app|packages|infra|cdk)/',
};

export function loadConfig(root) {
  const f = join(root, 'ai/config.json');
  if (!existsSync(f)) return { ...DEFAULTS };
  try {
    return { ...DEFAULTS, ...JSON.parse(readFileSync(f, 'utf8')) };
  } catch {
    return { ...DEFAULTS };
  }
}
