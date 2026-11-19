import http from 'node:http';
import { handle } from './app.mjs';
import { info } from './lib/log.mjs';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function start(port = Number(process.env.PORT ?? 3000)) {
  const server = http.createServer(handle);
  return new Promise((resolve) => {
    server.listen(port, () => {
      info('listening', { port: server.address().port });
      resolve(server);
    });
  });
}

const isMain = () => { try { return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1] || ''); } catch { return false; } };
if (isMain()) start();
