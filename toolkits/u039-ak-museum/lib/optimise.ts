import type { SpatialAlgorithmContext } from '@student-api';
import { museum, type Museum } from './graph';
import { candidates } from './movement';
import { multi, permanentIds } from './partitions';
import { space } from './space';
import { circulationBudget, circulationNetwork, moveLimit, searchStats } from './edge-search';

type Door = ReturnType<typeof candidates>[number];
type Score = { costs: number[], text: string };

// Lower costs win. Equal scores retain the first numeric endpoint pair.
function better(a: Score, b: Score) {
  for (const [i,cost] of a.costs.entries()) {
    if (cost !== b.costs[i]) return cost < b.costs[i]!;
  }
  return false;
}

export function optimise(ctx: SpatialAlgorithmContext, stats = searchStats()) {
  const priority = String(ctx.params.priority ?? 'Circulation');
  const circulation = priority === 'Circulation';
  function result(summary: string, door?: Door) {
    const operations = door ? [{ op: 'add-edge' as const, ...door, relationship: 'access' as const }] : [];
    return { kind: 'transformation' as const, operations,
      summary: summary + ' Added doors: ' + operations.length + '.' };
  }
  if (!circulation && priority !== 'Adaptability') return result('Choose Circulation or Adaptability.');
  const area = circulation ? undefined : space(ctx, Number(ctx.params.minimum ?? 0));
  if (area?.missing) return result('Gallery area missing. Cannot check minimum.');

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
  const classification = circulation ? [] : permanentIds(ctx);
  if (typeof classification === 'string') return result(classification);
  const permanent = classification;
  const budget = { trials: 1800000 };
  const search = circulation ? circulationBudget(20) : undefined;
  function score(model: Museum): Score | string | undefined {
    if (!area) {
      const net = circulationNetwork(model, moveLimit, search, stats);
      if (typeof net === 'string') return net;
      const {repeats, revisits, steps} = net;
      return { costs: [repeats, revisits, steps],
        text: `${repeats} repeated traversals, ${revisits} gallery revisits, ${steps} steps` };
    }
    const data = multi(model, budget, true, [2,3,4], area.accepts, permanent);
    if (data.total === null) return;
    const capacity = data.rows.reduce((max,r) => r.count ? r.k : max, 0);
    const reason = data.invalid ? ' (invalid permanent exhibition: ' + data.invalid + ')' : '';
    return { costs: [-capacity, -data.total],
      text: `max exhibitions ${capacity || 'none'}, ${data.total} configurations${reason}` };
  }
  const before = score(base);
  if (typeof before === 'string') return result('Baseline: ' + before);
  if (!before) return result('Baseline search incomplete. No optimum established.');
  const start = 'Before: ' + before.text + '. ';

  // Identify eligible walls only after the baseline search completes.
  const options = candidates(ctx);
  if (!options.length) return result(start + 'No eligible shared walls. Check shared circulation and adjacency.');
  let best: (Score & { door: Door }) | undefined;
  let tested = 0;

  // Rebuild each virtual layout from the baseline. Keep new edges last, in application order.
  const lastId = edges.reduce((max, e) => Math.max(max, e.id), 0);
  // Each trial adds exactly one door to the unchanged original layout.
  for (const door of options) {
    const extra = { ...door, id: lastId + 1, relationship: 'access', custom: { walkable: true } };
    const model = museum({nodes, edges: [...edges, extra]}, id => id === extra.id ? 'direct' : statuses.get(id));
    const trial = typeof model === 'string' ? undefined : score(model);
    if (typeof trial === 'string') {
      return result(start + `Door ${door.source}–${door.target} (${tested} of ${options.length} locations completed): ${trial}`);
    }
    if (!trial) return result(start + `Search incomplete after ${tested} of ${options.length} locations. No optimum established.`);
    tested++;
    if (!best || better(trial, best)) best = { ...trial, door };
  }
  if (!best || !better(best, before)) return result(start + `No qualifying improvement in ${tested} locations.`);

  // Each gallery endpoint loses one face of the single opening.
  const {source, target} = best.door;
  const faces = [source, target].filter(id => base.galleries.includes(id)).length;
  const loss = (1.00 * 2.20 * faces).toFixed(2);
  const walls = `Exhibition Wall Area Lost — ${source}–${target}: ${loss} m². Total: ${loss} m².`;
  return result(start + 'After: ' + best.text + '. ' + walls, best.door);
}
