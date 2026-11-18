// Minimal schema validation. Unknown fields are rejected (policy: secure-api-review).
// Schema shape: { field: { type: 'string'|'number'|'boolean', required?: bool, max?: number } }

export function validate(schema, body) {
  const errors = [];
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: ['body must be a JSON object'] };
  }
  for (const key of Object.keys(body)) {
    if (!(key in schema)) errors.push(`unknown field: ${key}`);
  }
  for (const [key, rule] of Object.entries(schema)) {
    const v = body[key];
    if (v === undefined) {
      if (rule.required) errors.push(`missing field: ${key}`);
      continue;
    }
    if (typeof v !== rule.type) errors.push(`${key} must be ${rule.type}`);
    if (rule.max !== undefined && typeof v === 'string' && v.length > rule.max) {
      errors.push(`${key} exceeds ${rule.max} chars`);
    }
  }
  return { ok: errors.length === 0, errors };
}
