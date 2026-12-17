import type { SpatialAlgorithmContext } from '@student-api';
import { museum, type Museum } from './graph';
import { candidates } from './movement';
import { multi } from './partitions';
import { space } from './space';
import { shortestCirculation, tour } from './tours';

type Doors = ReturnType<typeof candidates>;
type Score = { doors: Doors, revisits: number, repeats: number | null, steps: number, capacity: number, total: number };

// Compare capacity before counting alternative layouts at equal capacity.
function adaptability(a: Score, b: Score) {
  return a.capacity - b.capacity || a.total - b.total;
}

// Positive means a wins. Identical scores keep the first numeric room pairs.
function compare(a: Score, b: Score, priority: string) {
  const fewer = b.doors.length - a.doors.length;
  const visits = b.revisits - a.revisits;
  const circulation = (b.repeats ?? 0) - (a.repeats ?? 0) || b.steps - a.steps;
  if (priority === 'Circulation') return circulation || fewer;
  if (priority === 'Adaptability') return adaptability(a,b) || visits || fewer;
  return fewer || circulation || adaptability(a,b);
}

function metrics(s: Score) {
  const route = s.repeats === null ? `${s.revisits} revisits` :
    `${s.repeats} repeated traversals, ${s.steps} steps, ${s.revisits} gallery revisits`;
  return `${route}, max exhibitions ${s.capacity || 'none'}, ${s.total} configurations`;
}

export function optimise(ctx: SpatialAlgorithmContext) {
  const priority = String(ctx.params.priority ?? 'Circulation');
  const maximum = Number(ctx.params.maximum ?? 1);
  const area = space(ctx, Number(ctx.params.minimum ?? 0));
  function result(summary: string, doors: Doors = []) {
    const operations = doors.map(({source, target}) =>
      ({ op: 'add-edge' as const, source, target, relationship: 'access' as const }));
    return { kind: 'transformation' as const, operations,
      summary: summary + ' Added doors: ' + doors.length + '.' };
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
    // Adaptability retains its original minimum-revisit tie-break.
    const route = priority === 'Adaptability' ? tour(model, 'revisits', 200000, budget) :
      shortestCirculation(model, budget);
    if (typeof route === 'string') return;
    const data = multi(model, budget, true, [2,3,4], area.accepts);
    if (data.total === null) return;
    const capacity = data.rows.reduce((max,r) => r.count ? r.k : max, 0);
    const repeats = 'repeats' in route ? Number(route.repeats) : null;
    return { doors, revisits: route.revisits, repeats, steps: route.steps, total: data.total, capacity };
  }
  const before = score(base, []);
  if (!before) return result('Baseline search incomplete. No optimum established.');
  const start = 'Before: ' + metrics(before) + '. ';
  if (before.repeats === 0) {
    return result(start + 'No repeated connections on the selected shortest tour. No reduction possible.');
  }
  const options = candidates(ctx);
  if (!options.length) return result(start + 'No eligible shared walls. Check Connectable.');
  let best: Score | undefined;
  let tested = 0;

  // Rebuild each virtual layout from the baseline. Keep new edges last, in application order.
  const lastId = edges.reduce((max, e) => Math.max(max, e.id), 0);
  function evaluate(doors: Doors) {
    if (tested >= 2000) return false;
    const extra = doors.map((d,i) => ({ ...d, id: lastId + i + 1, custom: {walkable: true, sealable} }));
    const model = museum({nodes, edges: [...edges, ...extra]}, id => id > lastId ? 'direct' : statuses.get(id));
    if (typeof model === 'string') return false;
    const trial = score(model, doors);
    if (!trial) return false;
    tested++;
    const fewer = trial.repeats !== null && trial.repeats < before!.repeats!;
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

  // Report only the selected doors. Each gallery loses one face of the opening.
  const openingArea = 1.00 * 2.20;
  let total = 0;
  const pairs = best.doors.map(({source, target}) => {
    const faces = [source, target].filter(id => base.galleries.includes(id)).length;
    const loss = openingArea * faces;
    total += loss;
    return `${source}–${target}: ${loss.toFixed(2)} m²`;
  });
  const walls = `Exhibition Wall Area Lost — ${pairs.join(', ')}. Total: ${total.toFixed(2)} m².`;
  return result(start + 'After: ' + metrics(best) + '. ' + walls, best.doors);
}
