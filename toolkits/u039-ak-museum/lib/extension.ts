import type { SpatialAlgorithmContext, SpatialOperation } from '@student-api';
import { museum, type Museum } from './graph';
import { multi } from './partitions';
import { shortestCirculation } from './tours';
import { space } from './space';
import { placements, doorSets, type Placement } from './placements';

type Candidate = { site: Placement, doors: number[] };
type Budget = { trials: number, moves: number };

// Run the same two analyses as the museum, without retaining exhibition drawings.
function measure(model: Museum, accepts: (ids: number[]) => boolean, budget: Budget) {
  const tour = shortestCirculation(model, budget);
  if (typeof tour === 'string') return;
  const data = multi(model, budget, true, [2,3,4], accepts);
  if (data.total === null) return;
  const counts = data.rows.map(row => row.count!);
  const capacity = data.rows.reduce((max,row) => row.count ? row.k : max, 0);
  return { repeats: tour.repeats, steps: tour.steps, revisits: tour.revisits,
    counts, capacity, total: data.total };
}

type Measures = NonNullable<ReturnType<typeof measure>>;
type Option = Candidate & { score: Measures };

// Negative means a ranks ahead. Exact ties retain the first sorted placement and door set.
function compare(a: Option, b: Option, circulation: boolean) {
  const x = a.score, y = b.score;
  const movement = x.repeats - y.repeats || x.steps - y.steps;
  const doors = a.doors.length - b.doors.length;
  if (circulation) return movement || x.revisits - y.revisits || doors || y.total - x.total;
  return y.capacity - x.capacity || y.total - x.total || movement || doors;
}

// Keep the before and after values in the same order in every preview.
function differences(a: Measures, b: Measures) {
  return [
    'Circulation — Before → After',
    `Repeated Connections: ${a.repeats} → ${b.repeats}. Tour Steps: ${a.steps} → ${b.steps}. Gallery Revisits: ${a.revisits} → ${b.revisits}.`,
    'Exhibition Adaptability — Before → After',
    a.counts.map((n,i) => `${i+2} exhibitions: ${n} → ${b.counts[i]}`).join(' · '),
    `Total configurations: ${a.total} → ${b.total}. Maximum feasible (2–4): ${a.capacity || 'none'} → ${b.capacity || 'none'}.`,
  ].join('\n');
}

function result(summary: string, operations: SpatialOperation[] = []) {
  return { kind: 'transformation' as const, summary, operations };
}

export function extend(ctx: SpatialAlgorithmContext) {
  const width = Number(ctx.params.width ?? 3), depth = Number(ctx.params.depth ?? 2);
  const maximum = Number(ctx.params.maximum ?? 2), minimum = Number(ctx.params.minimum ?? 0);
  const circulation = ctx.params.priority === 'Circulation';
  const nodes = ctx.design.nodes;

  // Check limits before generating any hypothetical rooms.
  if (![width,depth].every(n => Number.isInteger(n) && n >= 1 && n <= 32)) {
    return result('Choose whole gallery dimensions from 1 to 32 cells.');
  }
  if (![1,2,3].includes(maximum)) return result('Choose one, two or three doors.');
  if (nodes.length >= 20) return result('The 20-room limit includes the extension. Start with at most 19 rooms.');
  const added = width * depth * 9;
  const cells = nodes.reduce((sum,n) => sum + n.size[0]*n.size[1]*n.size[2], 0);
  if (cells + width * depth > 20000) return result('Extension exceeds the building cell limit.');

  // Keep every existing walkability, sealability and resolution decision.
  const edges = ctx.design.edges.map(e => ({ ...e, custom: ctx.edgeCustom(e.id) }));
  const statuses = new Map(edges.map(e => [e.id, ctx.metrics.value('resolution-status', e.id)]));
  const base = museum({ nodes, edges }, id => statuses.get(id));
  if (typeof base === 'string') return result(base);
  if (base.unreachable.length) return result('No complete baseline tour. Connect unreachable galleries first.');
  const connectable = ctx.customFields.nodes.find(f => f.key === 'connectable');
  if (!connectable) return result('Add toolkit attributes to this project to enable Connectable.');
  if (connectable.default === false) return result('New rooms default to non-connectable. Check project attributes.');
  const enabled = (key: string) => ctx.customFields.edges.find(f => f.key === key)?.default !== false;
  if (!enabled('walkable')) return result('New doors default to non-walkable. Check project attributes.');
  const sealable = enabled('sealable');
  const area = space(ctx, minimum);
  const { gallery, total } = area;
  if (gallery === undefined || !total) return result('Existing built floor areas unavailable.');

  // Use local IDs only for graph calculations. New IDs sort last, as after Apply.
  const newId = Math.max(...nodes.map(n => n.id)) + 1;
  const lastEdge = edges.reduce((max,e) => Math.max(max,e.id), 0);
  const extended = [...nodes, { id: newId, function: 'gallery' }];
  function accepts(ids: number[]) {
    const existing = area.sum(ids.filter(id => id !== newId))!;
    return existing + (ids.includes(newId) ? added : 0) >= minimum;
  }

  // Each viable site must allow at least one direct door.
  const sites = placements(ctx, statuses, width, depth, ctx.params.rotate !== false);
  if (typeof sites === 'string') return result('Search incomplete. ' + sites);
  const cache = new Map<string, Measures>();
  let evaluated = 0, reused = 0;
  const stats = () => `Feasible placements: ${sites.length}. Evaluated candidates: ${evaluated}. Equivalent graph evaluations reused: ${reused}.`;
  const incomplete = () => result('Search incomplete. Limit reached. No optimum established.\n' + stats());
  if (!sites.length) return result('Search complete. No clear site with an eligible shared wall.\n' + stats());

  // Share the same work limits as 03-A across the baseline and all distinct graphs.
  const budget = { trials: 1800000, moves: 2000000 };
  const before = measure(base, area.accepts, budget);
  if (!before) return result('Search incomplete. Baseline calculation reached its limit.\n' + stats());
  let best: Option | undefined;
  for (const site of sites) {
    for (const doors of doorSets(site.neighbours, maximum)) {
      // Site and rotation cannot change the graph or area for the same endpoint set.
      const key = doors.join(',');
      let score = cache.get(key);
      if (score) reused++;
      else {
        if (cache.size >= 2000) return incomplete();
        const links = doors.map((source,i) => ({ id: lastEdge+i+1, source, target: newId,
          custom: { walkable: true, sealable } }));
        const model = museum({ nodes: extended, edges: [...edges,...links] },
          id => id > lastEdge ? 'direct' : statuses.get(id));
        if (typeof model === 'string') return result('Search incomplete. ' + model);
        score = measure(model, accepts, budget);
        if (!score) return incomplete();
        cache.set(key, score);
      }
      evaluated++;
      const improves = circulation ? score.repeats < before.repeats : score.capacity > before.capacity;
      const option = { site, doors, score };
      if (improves && (!best || compare(option, best, circulation) < 0)) best = option;
    }
  }
  if (!best) {
    const objective = circulation ? 'reduces repeated traversals' : 'raises maximum feasible exhibitions (2–4)';
    return result('Search complete. No extension ' + objective + '.\n' + stats());
  }

  // Use one local reference for all new direct doors. Existing rooms stay untouched.
  const { site, doors, score } = best;
  const w = site.right - site.x, d = site.top - site.y;
  const operations: SpatialOperation[] = [
    { op: 'add-node', ref: 'extension', function: 'gallery', position: [site.x,site.y,0], size: [w,d,1] },
  ];
  for (const source of doors) {
    operations.push({ op: 'add-edge', source, target: 'extension', relationship: 'access' });
  }

  // Each door takes one new gallery face and possibly one existing gallery face.
  const existingFaces = doors.filter(id => base.galleries.includes(id)).length;
  const cost = (faces: number) => (faces * 1.00 * 2.20).toFixed(2);
  const ratio = (extra: number) => (100 * (gallery + extra) / (total + extra)).toFixed(1) + '%';
  return result([
    `Proposed extension at [${site.x}, ${site.y}, 0], ${w} × ${d} × 1 cells. Added gallery area: ${added} m².`,
    `New doors: ${doors.length}. Connected room IDs: ${doors.join(', ')}.`,
    differences(before,score),
    'Exhibition Space — Before → After',
    `Gallery: ${gallery} → ${gallery+added} m². Total modelled: ${total} → ${total+added} m². Gallery ratio: ${ratio(0)} → ${ratio(added)}.`,
    `Estimated existing exhibition wall lost: ${cost(existingFaces)} m². Total gallery-facing door openings: ${cost(existingFaces+doors.length)} m².`,
    'Search complete. ' + stats(),
  ].join('\n'), operations);
}
