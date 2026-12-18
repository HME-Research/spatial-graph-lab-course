import type { SpatialAlgorithmContext } from '@student-api';
import { museum, type Museum } from './graph';
import { candidates } from './movement';
import { multi, permanentIds } from './partitions';
import { space } from './space';
import { circulationNetwork } from './circulation-network';

type Doors = ReturnType<typeof candidates>;
type Score = { doors: Doors, costs: number[], text: string };

// Lower costs win. Door count and numeric pair order follow from enumeration order.
function better(a: Score, b: Score) {
  for (const [i,cost] of a.costs.entries()) {
    if (cost !== b.costs[i]) return cost < b.costs[i]!;
  }
  return false;
}

export function optimise(ctx: SpatialAlgorithmContext) {
  const priority = String(ctx.params.priority ?? 'Circulation');
  const maximum = Number(ctx.params.maximum ?? 1);
  const circulation = priority === 'Circulation';
  function result(summary: string, doors: Doors = []) {
    const operations = doors.map(({source, target}) =>
      ({ op: 'add-edge' as const, source, target, relationship: 'access' as const }));
    return { kind: 'transformation' as const, operations,
      summary: summary + ' Added doors: ' + doors.length + '.' };
  }
  if (!circulation && priority !== 'Adaptability') return result('Choose Circulation or Adaptability.');
  const area = circulation ? undefined : space(ctx, Number(ctx.params.minimum ?? 0));
  if (area?.missing) return result('Gallery area missing. Cannot check minimum.');
  if (![1,2,3].includes(maximum)) return result('Choose one, two or three doors.');

  // Resolve existing edges once. Proposed access edges inherit the project defaults.
  const nodes = ctx.design.nodes.map(n => ({ ...n, custom: ctx.nodeCustom(n.id) }));
  const edges = ctx.design.edges.map(e => ({ ...e, custom: ctx.edgeCustom(e.id) }));
  const statuses = new Map(edges.map(e => [e.id, ctx.metrics.value('resolution-status', e.id)]));
  const base = museum({nodes, edges}, id => statuses.get(id));
  if (typeof base === 'string') return result(base);
  if (circulation && base.unreachable.length) return result('No baseline tour. Connect unreachable galleries first.');
  const enabled = (key: string) => ctx.customFields.edges.find(f => f.key === key)?.default !== false;
  if (!enabled('walkable')) return result('New edges default to non-walkable. Check project attributes.');

  // Each priority evaluates only its own research objective.
  const options = candidates(ctx);
  const permanent = circulation ? [] : permanentIds(ctx);
  const budget = { trials: 1800000, work: 2000000 };
  function score(model: Museum, doors: Doors): Score | undefined {
    if (!area) {
      const net = circulationNetwork(model, 1000000, budget);
      if (typeof net === 'string') return;
      const {repeats, revisits, steps} = net;
      return { doors, costs: [repeats, revisits, steps],
        text: `${repeats} repeated traversals, ${revisits} gallery revisits, ${steps} steps` };
    }
    const data = multi(model, budget, true, [2,3,4], area.accepts, permanent);
    if (data.total === null) return;
    const capacity = data.rows.reduce((max,r) => r.count ? r.k : max, 0);
    const reason = data.invalid ? ' (invalid permanent exhibition: ' + data.invalid + ')' : '';
    return { doors, costs: [-capacity, -data.total],
      text: `max exhibitions ${capacity || 'none'}, ${data.total} configurations${reason}` };
  }
  const before = score(base, []);
  if (!before) return result('Baseline search incomplete. No optimum established.');
  const start = 'Before: ' + before.text + '. ';
  if (!options.length) return result(start + 'No eligible shared walls. Check shared circulation and adjacency.');
  let best: Score | undefined;
  let tested = 0;

  // Rebuild each virtual layout from the baseline. Keep new edges last, in application order.
  const lastId = edges.reduce((max, e) => Math.max(max, e.id), 0);
  function evaluate(doors: Doors) {
    if (tested >= 2000) return false;
    const extra = doors.map((d,i) => ({ ...d, id: lastId + i + 1, relationship: 'access', custom: {walkable: true} }));
    const model = museum({nodes, edges: [...edges, ...extra]}, id => id > lastId ? 'direct' : statuses.get(id));
    if (typeof model === 'string') return false;
    const trial = score(model, doors);
    if (!trial) return false;
    tested++;
    if (!best || better(trial, best)) best = trial;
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
  }
  if (!best || !better(best, before)) return result(start + `No qualifying improvement in ${tested} sets.`);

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
  return result(start + 'After: ' + best.text + '. ' + walls, best.doors);
}
