// True when this module is the script node was started with.
// Compares real paths: a symlinked dir (macOS /var -> /private/var) or a space in the path
// must not make a script silently skip main() and exit 0.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function isMain(metaUrl) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(metaUrl)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}
