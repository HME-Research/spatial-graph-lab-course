import type { DesignAnalysisContext, SpatialAlgorithmContext } from '@student-api';
import { publicRoom, bfs, physicalGraph, type Graph } from './graph';

type Context = DesignAnalysisContext | SpatialAlgorithmContext;

// Apply project defaults in transforms. Analyses already receive resolved fields.
export function movement(ctx: Context) {
  const { nodes, edges } = ctx.design;
  const links = 'edgeCustom' in ctx
    ? edges.map(edge => ({ ...edge, custom: ctx.edgeCustom(edge.id) }))
    : edges;
  return physicalGraph({ nodes, edges: links }, id => ctx.metrics.value('resolution-status', id));
}

// Record one distance table for the current layout.
export function routes(graph: Graph) {
  return new Map([...graph.keys()].map(id => [id, bfs(graph, id).depth]));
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
export function candidates(ctx: Context) {
  const rooms = ctx.design.nodes.filter(room => {
    const fields = 'nodeCustom' in ctx ? ctx.nodeCustom(room.id) : room.custom;
    return publicRoom(room, fields);
  });
  const taken = new Set(ctx.design.edges.map(({ source, target }) =>
    Math.min(source, target) + '-' + Math.max(source, target)));

  // Require a shared wall with overlapping storeys. Exclude floor-only contact.
  const doors: Door[] = [];
  for (const a of rooms) {
    for (const b of rooms) {
      const source = a.id, target = b.id;
      if (source >= target || taken.has(source + '-' + target)) continue;
      if (a.position[2] >= b.position[2] + b.size[2] ||
          b.position[2] >= a.position[2] + a.size[2]) continue;
      if (!ctx.touches(source, target)) continue;
      if ('canRelate' in ctx && !ctx.canRelate(source, target)) continue;
      doors.push({ source, target });
    }
  }
  return doors.sort((a,b) => a.source - b.source || a.target - b.target);
}

// Keep the original single-door distance comparison available for research.
export function study(ctx: Context) {
  const table = routes(movement(ctx));
  const before = efficiency(table);
  const trials = candidates(ctx).map(({ source, target }) => {
    const after = efficiency(table, { source, target });
    return { source, target, after, gain: before.mean - after.mean, maxGain: before.max - after.max };
  });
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
  if (!best) return { summary: 'No unlinked public rooms share a wall.', operations: [] };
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
