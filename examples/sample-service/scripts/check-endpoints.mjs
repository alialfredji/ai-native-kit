// Policy check used by the secure-api-review skill, CI and evals.
// Rules (docs/policies/security.md):
//   - every non-GET route: auth=true, schema present, audit=true
//   - every route declares auth/schema/audit explicitly
import { routes } from '../src/routes.mjs';

const problems = [];
for (const r of routes) {
  const id = `${r.method} ${r.path}`;
  for (const key of ['auth', 'schema', 'audit']) {
    if (!(key in r)) problems.push(`${id}: missing explicit "${key}"`);
  }
  if (r.method !== 'GET') {
    if (r.auth !== true) problems.push(`${id}: state-changing route must require gateway auth`);
    if (!r.schema) problems.push(`${id}: state-changing route must declare a schema`);
    if (r.audit !== true) problems.push(`${id}: state-changing route must emit an audit event`);
  }
}

if (problems.length) {
  process.stderr.write(`check-endpoints FAILED\n${problems.map((p) => '  - ' + p).join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`check-endpoints ok (${routes.length} routes)\n`);
