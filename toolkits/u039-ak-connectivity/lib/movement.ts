import type { DesignAnalysisContext, SpatialAlgorithmContext } from '@student-api';

type Context = DesignAnalysisContext | SpatialAlgorithmContext;
type Graph = Map<number, number[]>;

// Keep isolated rooms and only allow movement along built, walkable links.
export function movement(ctx: Context) {
  const graph: Graph = new Map();
  for (const room of ctx.design.nodes) graph.set(room.id, []);
  for (const edge of ctx.design.edges) {
    const fields = 'edgeCustom' in ctx ? ctx.edgeCustom(edge.id) : edge.custom;
    const status = ctx.metrics.value('resolution-status', edge.id);
    if (fields.walkable !== true || (status !== 'direct' && status !== 'routed')) continue;
    graph.get(edge.source)!.push(edge.target);
    graph.get(edge.target)!.push(edge.source);
  }
  return graph;
}

// Visit rooms in layers. The first visit gives the shortest distance.
export function depths(graph: Graph, start: number) {
  const distance = new Map([[start, 0]]);
  const queue = [start];
  for (const room of queue) {
    for (const next of graph.get(room)!) {
      if (distance.has(next)) continue;
      distance.set(next, distance.get(room)! + 1);
      queue.push(next);
    }
  }
  return distance;
}

// Record one distance table for the current layout.
export function routes(graph: Graph) {
  return new Map([...graph.keys()].map(id => [id, depths(graph, id)]));
}

type Routes = ReturnType<typeof routes>;
type Door = { source: number, target: number };

// A shortest path either stays unchanged or crosses the new door once in either direction.
export function efficiency(table: Routes, door?: Door) {
  const d = (a: number, b: number) => table.get(a)!.get(b) ?? Infinity;
  let sum = 0, max = 0, pairs = 0;
  for (const a of table.keys()) {
    for (const b of table.keys()) {
      if (a >= b) continue;
      let steps = d(a, b);
      if (door) {
        const { source: x, target: y } = door;
        steps = Math.min(steps, d(a, x) + 1 + d(y, b), d(a, y) + 1 + d(x, b));
      }
      if (!Number.isFinite(steps)) continue;
      sum += steps;
      max = Math.max(max, steps);
      pairs++;
    }
  }
  const unreachable = table.size * (table.size - 1) / 2 - pairs;
  return { pairs, unreachable, mean: pairs ? sum / pairs : 0, max };
}

// Reserve even blocked or unresolved relationships because the app forbids duplicates.
export function study(ctx: Context) {
  const table = routes(movement(ctx));
  const before = efficiency(table);
  const rooms = ctx.design.nodes.filter(room => {
    const fields = 'nodeCustom' in ctx ? ctx.nodeCustom(room.id) : room.custom;
    return fields.connectable === true;
  });
  const taken = new Set(ctx.design.edges.map(({ source, target }) =>
    Math.min(source, target) + '-' + Math.max(source, target)));

  // Require a shared wall with overlapping storeys. Exclude floor-only contact.
  const trials = [];
  for (const a of rooms) {
    for (const b of rooms) {
      const source = a.id, target = b.id;
      if (source >= target || taken.has(source + '-' + target)) continue;
      if (a.position[2] >= b.position[2] + b.size[2] ||
          b.position[2] >= a.position[2] + a.size[2]) continue;
      if (!ctx.touches(source, target)) continue;
      const after = efficiency(table, { source, target });
      trials.push({ source, target, after, gain: before.mean - after.mean,
        maxGain: before.max - after.max });
    }
  }

  // Compare unrounded means, then maxima, then numeric room ids.
  trials.sort((a, b) => a.after.mean - b.after.mean || a.after.max - b.after.max ||
    a.source - b.source || a.target - b.target);
  const best = trials[0];
  const ties = trials.filter(t => t.after.mean === best?.after.mean);
  return { before, best, ties, trials };
}

// Keep small changes visible in the preview.
export const fmt = (n: number) => String(Number(n.toPrecision(5)));

export function proposal(ctx: SpatialAlgorithmContext) {
  const { before, best } = study(ctx);
  if (!best) return { summary: 'No unlinked, connectable rooms share a wall.', operations: [] };
  if (!before.pairs || best.gain <= 0) {
    return { summary: before.pairs ? 'No valid door reduces mean distance.' :
      'No reachable pair for a baseline mean.', operations: [] };
  }

  // Ask the app to create one access relationship.
  const { source, target, after, gain, maxGain } = best;
  const summary = `Door ${source}–${target}. Mean ${fmt(before.mean)} → ${fmt(after.mean)} (gain ${fmt(gain)}). ` +
    `Max ${before.max} → ${after.max} (gain ${maxGain}). Pairs ${before.pairs} → ${after.pairs}.`;
  return { summary, operations: [{ op: 'add-edge' as const, source, target, relationship: 'access' as const }] };
}
