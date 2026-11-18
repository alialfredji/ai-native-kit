// Shows where every work item is in the loop, based on which artifacts exist.
import { join } from 'node:path';
import { workItems, frontmatter } from './lib/artifacts.mjs';

const rows = workItems().map((w) => {
  const i = frontmatter(join(w.dir, 'intent.md'));
  const s = frontmatter(join(w.dir, 'spec.md'));
  const p = frontmatter(join(w.dir, 'plan.md'));
  const b = frontmatter(join(w.dir, 'brief.md'));
  if (b && !i) {
    const done = b.status === 'done';
    return { id: w.name, stage: done ? 'done (tier A)' : `A: brief ${b.status ?? 'draft'}`, next: done ? '-' : `/build ${w.id} (brief is the plan)` };
  }
  let stage = '1 Plan: draft intent';
  let next = '/spec ' + w.id + ' (after PO accepts intent)';
  if (i?.status === 'rejected') [stage, next] = ['closed', '-'];
  else if (i?.status === 'accepted' && !s) [stage, next] = ['2 Design: needs spec', `/spec ${w.id}`];
  else if (s && s.build_decision !== 'go') [stage, next] = ['2 Design: spec in review', 'PO resolves concerns, sets build_decision: go'];
  else if (s && !p) [stage, next] = ['3 Build: needs plan', `/plan ${w.id} (plan mode)`];
  else if (p && p.status !== 'done') [stage, next] = [`3-4 Build/Test: plan ${p.status}`, `/build ${w.id} then /verify ${w.id}`];
  else if (p?.status === 'done') [stage, next] = ['done', '-'];
  if (i?.status === 'draft') next = 'PO reviews intent.md, sets status: accepted';
  return { id: w.name, stage, next };
});

if (!rows.length) {
  process.stdout.write('no work items. Start one: /intent <idea>  or  make new name=<slug>\n');
} else {
  const pad = (s, n) => String(s).padEnd(n);
  process.stdout.write(`${pad('WORK', 34)}${pad('STAGE', 34)}NEXT\n`);
  for (const r of rows) process.stdout.write(`${pad(r.id, 34)}${pad(r.stage, 34)}${r.next}\n`);
}
