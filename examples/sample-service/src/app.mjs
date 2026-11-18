// HTTP request handling. Auth is enforced upstream by the API gateway, which
// verifies the JWT and forwards the subject in `x-gateway-user`.
import { routes } from './routes.mjs';
import { validate } from './lib/validate.mjs';
import { info, error } from './lib/log.mjs';

const MAX_BODY = 64 * 1024;

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw Object.assign(new Error('too large'), { status: 413 });
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('invalid json'), { status: 400 });
  }
}

export async function handle(req, res) {
  const url = new URL(req.url, 'http://local');
  const route = routes.find((r) => r.method === req.method && r.path === url.pathname);
  if (!route) return send(res, 404, { error: 'not found' });

  try {
    const user = req.headers['x-gateway-user'];
    if (route.auth && !user) return send(res, 401, { error: 'unauthenticated' });

    let body = {};
    if (route.schema) {
      body = await readJson(req);
      const result = validate(route.schema, body);
      if (!result.ok) return send(res, 400, { errors: result.errors });
    }

    const out = await route.handler({ body, user, query: url.searchParams });
    info('request', { method: req.method, path: url.pathname, status: out.status });
    return send(res, out.status, out.body);
  } catch (err) {
    const status = err.status ?? 500;
    error('request_failed', { method: req.method, path: url.pathname, status, reason: err.message });
    return send(res, status, { error: status === 500 ? 'internal error' : err.message });
  }
}
