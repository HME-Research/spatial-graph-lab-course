import { bfs, type Graph } from './graph';

// Search once from each gallery, allowing paths through common spaces.
export function encounter(graph: Graph, galleries: number[]) {
  const searches = new Map(galleries.map(id => [id, bfs(graph, id)]));
  const scores = new Map<number, number>();
  const excluded = new Set<string>();
  for (const target of galleries) {
    let total = 0;
    let pairs = 0;
    // Consider each unordered pair of other galleries once.
    for (const [index, a] of galleries.entries()) {
      if (a === target) continue;
      const fromA = searches.get(a)!;
      for (const b of galleries.slice(index + 1)) {
        if (b === target) continue;
        const distance = fromA.depth.get(b);
        if (distance === undefined) {
          excluded.add(a + '–' + b);
          continue;
        }
        pairs++;
        // Combine shortest halves only if they form a shortest path.
        const fromTarget = searches.get(target)!;
        const first = fromA.depth.get(target);
        const second = fromTarget.depth.get(b);
        if (first !== undefined && second !== undefined && first + second === distance) {
          total += fromA.paths.get(target)! * fromTarget.paths.get(b)! / fromA.paths.get(b)!;
        }
      }
    }
    // Leave unavailable galleries out of the colour scale.
    if (pairs) scores.set(target, total / pairs);
  }
  return { scores, excluded };
}
