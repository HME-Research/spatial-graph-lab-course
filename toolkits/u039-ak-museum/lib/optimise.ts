import type { SpatialAlgorithmContext } from '@student-api';
import { museum, type Museum } from './graph';
import { candidates } from './movement';
import { multi } from './partitions';
import { space } from './space';
import { tour } from './tours';

type Doors = ReturnType<typeof candidates>;
type Score = { doors: Doors, revisits: number, capacity: number, total: number };

// Compare capacity before counting alternative layouts at equal capacity.
function adaptability(a: Score, b: Score) {
  return a.capacity - b.capacity || a.total - b.total;
}

// Positive means a wins. Identical scores keep the first numeric room pairs.
function compare(a: Score, b: Score, priority: string) {
  const fewer = b.doors.length - a.doors.length;
  const visits = b.revisits - a.revisits;
  if (priority === 'Circulation') return visits || fewer || a.total - b.total;
  if (priority === 'Adaptability') return adaptability(a,b) || visits || fewer;
  return fewer || visits || adaptability(a,b);
}

function metrics(s: Score) {
  return `${s.revisits} revisits, max exhibitions ${s.capacity || 'none'}, ${s.total} configurations`;
}

export function optimise(ctx: SpatialAlgorithmContext) {
  const priority = String(ctx.params.priority ?? 'Circulation');
  const maximum = Number(ctx.params.maximum ?? 1);
  const area = space(ctx, Number(ctx.params.minimum ?? 0));
  function result(summary: string, doors: Doors = []) {
    const operations = doors.map(({source, target}) =>
      ({ op: 'add-edge' as const, source, target, relationship: 'access' as const }));
    return { kind: 'transformation' as const, operations,
      summary: summary + ' ' + area.text + ' Net wall loss unavailable. Added doors: ' + doors.length + '.' };
  }
  if (area.missing) return result('Gallery area missing. Cannot check minimum.');
  if (![1,2,3].includes(maximum)) return result('Choose one, two or three doors.');

  // Resolve existing edges once. Proposed access edges inherit the project defaults.
  const nodes = ctx.design.nodes;
  const edges = ctx.design.edges.map(e => ({ ...e, custom: ctx.edgeCustom(e.id) }));
  const statuses = new Map(edges.map(e => [e.id, ctx.metrics.value('resolution-status', e.id)]));
  const base = museum({nodes, edges}, id => statuses.get(id));
  if (typeof base === 'string') return result(base);
  if (base.unreachable.length) return result('No baseline tour. Connect unreachable galleries first.');
  const enabled = (key: string) => ctx.customFields.edges.find(f => f.key === key)?.default !== false;
  if (!enabled('walkable')) return result('New edges default to non-walkable. Check project attributes.');
  const sealable = enabled('sealable');

  // Share work limits across layouts. Multi caches group checks within each layout.
  const budget = { trials: 1800000, moves: 2000000 };
  function score(model: Museum, doors: Doors): Score | undefined {
    const route = tour(model, 'revisits', 200000, budget);
    if (typeof route === 'string') return;
    const data = multi(model, budget, true, [2,3,4], area.accepts);
    if (data.total === null) return;
    const capacity = data.rows.reduce((max,r) => r.count ? r.k : max, 0);
    return { doors, revisits: route.revisits, total: data.total, capacity };
  }
  const before = score(base, []);
  if (!before) return result('Baseline search incomplete. No optimum established.');
  const start = 'Before: ' + metrics(before) + '. ';
  if (priority !== 'Adaptability' && !before.revisits) {
    return result(start + 'Zero revisits already. No reduction possible.');
  }
  const options = candidates(ctx);
  if (!options.length) return result(start + 'No eligible shared walls. Check Connectable.');
  let best: Score | undefined;
  let tested = 0;

  // Rebuild each virtual layout from the baseline. Negative keys exist only in memory.
  function evaluate(doors: Doors) {
    if (tested >= 2000) return false;
    const extra = doors.map((d,i) => ({ ...d, id: -1-i, custom: {walkable: true, sealable} }));
    const model = museum({nodes, edges: [...edges, ...extra]}, id => id < 0 ? 'direct' : statuses.get(id));
    if (typeof model === 'string') return false;
    const trial = score(model, doors);
    if (!trial) return false;
    tested++;
    const fewer = trial.revisits < before!.revisits;
    const flexible = adaptability(trial, before!) > 0;
    const qualifies = priority === 'Circulation' ? fewer :
      priority === 'Adaptability' ? flexible : fewer && flexible;
    if (qualifies && (!best || compare(trial, best, priority) > 0)) best = trial;
    return true;
  }

  // Increasing indices visit each combination once, without permutations.
  function search(first: number, remaining: number, chosen: Doors): boolean {
    if (!remaining) return evaluate(chosen);
    for (let i = first; i <= options.length - remaining; i++) {
      if (!search(i + 1, remaining - 1, [...chosen, options[i]!])) return false;
    }
    return true;
  }
  for (let size = 1; size <= maximum; size++) {
    if (!search(0, size, [])) return result(start + `Search incomplete after ${tested} sets. No optimum established.`);
    if (priority === 'Minimum Intervention' && best) break;
  }
  if (!best) return result(start + `No qualifying improvement in ${tested} sets.`);
  const pairs = best.doors.map(d => d.source + '–' + d.target).join(', ');
  return result(start + 'After: ' + metrics(best) + '. Connect ' + pairs + '.', best.doors);
}
