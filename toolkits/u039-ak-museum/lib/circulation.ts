import type { Graph } from './graph';

// Between gallery visits, DFS needs just one simple path to each destination.
// A new gallery resets common-space visits, so alternate paths give the same choices.
function nextStops(graph: Graph, galleries: Set<number>, start: number, entrance: number) {
  const routes = new Map<number, number[]>();
  const seen = new Set([start]);
  const path = [start];
  function explore(current: number) {
    for (const next of graph.get(current)!) {
      if (seen.has(next)) continue;
      seen.add(next);
      path.push(next);
      // The entrance can also be crossed on the way to another gallery.
      if (galleries.has(next) || next === entrance) routes.set(next, path.slice(1));
      if (!galleries.has(next)) explore(next);
      path.pop();
    }
  }
  explore(start);
  return routes;
}

// Each DFS branch now represents one distinct gallery order.
export function circulation(graph: Graph, ids: number[], entrance: number, limit = 500000) {
  const galleries = new Set(ids);
  const stops = new Map([entrance, ...ids].map(id =>
    [id, nextStops(graph, galleries, id, entrance)]));
  const visited = new Set<number>();
  const route = [entrance];
  let example: number[] | undefined;
  let count = 0;

  function visit(current: number): boolean {
    // Stop large searches without presenting a partial count as exact.
    if (--limit < 0) return false;
    const choices = stops.get(current)!;
    if (visited.size === galleries.size) {
      const home = choices.get(entrance);
      if (home) {
        count++;
        example ??= route.concat(home);
      }
      return true;
    }
    // Backtrack to try every other unvisited gallery from this point.
    for (const [next, segment] of choices) {
      if (next === entrance || visited.has(next)) continue;
      visited.add(next);
      route.push(...segment);
      const complete = visit(next);
      route.length -= segment.length;
      visited.delete(next);
      if (!complete) return false;
    }
    return true;
  }
  const complete = visit(entrance);
  return { count: complete ? count : undefined, example };
}

// Divide by each factor of the gallery factorial to avoid very large products.
function diversityRatio(count: number, galleryCount: number) {
  let percent = count * 100;
  for (let factor = 2; factor <= galleryCount; factor++) percent /= factor;
  if (count > 0 && percent < 0.01) return '<0.01%';
  return percent.toFixed(2) + '%';
}

// A found route proves possibility even if the search stopped early.
export function circulationResult({ count, example }: ReturnType<typeof circulation>, galleryCount: number) {
  const status = example ? 'Possible' : count === undefined ? 'Unknown' : 'Impossible';
  const rows = [
    count === undefined ? 'Search incomplete · Valid sequences: unavailable' : 'Valid sequences',
    'Revisit-free: ' + status,
    'Diversity ratio: ' + (count === undefined ? 'unavailable' : diversityRatio(count, galleryCount)),
  ];

  // Keep whole room IDs and mark any omitted part of a long route.
  let text = rows.join('\u2028');
  if (example) {
    text += '\u2028Route: ';
    for (const [index, id] of example.entries()) {
      const next = text + (index ? ' → ' : '') + id;
      if (next.length + (index < example.length - 1 ? 4 : 0) > 300) {
        text += ' → …';
        break;
      }
      text = next;
    }
  }
  return { kind: 'analysis' as const, ...(count !== undefined && { value: count }), text };
}
