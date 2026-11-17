import http from 'node:http';
import { handle } from './app.mjs';
import { info } from './lib/log.mjs';

export function start(port = Number(process.env.PORT ?? 3000)) {
  const server = http.createServer(handle);
  return new Promise((resolve) => {
    server.listen(port, () => {
      info('listening', { port: server.address().port });
      resolve(server);
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) start();
