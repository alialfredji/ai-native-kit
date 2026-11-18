// Audit events for every state change (policy: docs/policies/security.md#audit).
import { log } from './log.mjs';

export function audit(action, { actor, resource, outcome = 'success', ...rest } = {}) {
  if (!actor) throw new Error('audit: actor is required');
  if (!resource) throw new Error('audit: resource is required');
  log('audit', action, { actor, resource, outcome, ...rest });
}
