// Structured logger. The only sanctioned way to write logs (see CLAUDE.md).
// PII fields are redacted before anything leaves the process.

export const PII_FIELDS = ['email', 'phone', 'name', 'address', 'ssn', 'personnummer', 'ip'];

export function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = PII_FIELDS.includes(k.toLowerCase()) ? '[REDACTED]' : redact(v);
    }
    return out;
  }
  return value;
}

let sink = (line) => process.stdout.write(line + '\n');

export function setSink(fn) {
  sink = fn;
}

export function log(level, msg, fields = {}) {
  sink(JSON.stringify({ ts: new Date().toISOString(), level, msg, ...redact(fields) }));
}

export const info = (msg, fields) => log('info', msg, fields);
export const warn = (msg, fields) => log('warn', msg, fields);
export const error = (msg, fields) => log('error', msg, fields);
