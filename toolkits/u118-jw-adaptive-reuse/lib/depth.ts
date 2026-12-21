import type { SpatialEdge } from '@student-api';

// Access and Open each count as one step in either direction.
export function depths(edges: readonly SpatialEdge[], start: number) {
  const links = new Map<number, number[]>();
  for (const {source, target} of edges) {
    if (!links.has(source)) links.set(source, []);
    if (!links.has(target)) links.set(target, []);
    links.get(source)!.push(target);
    links.get(target)!.push(source);
  }

  // Mark rooms as they enter the queue. A missing key means unreachable.
  const steps: Record<number, number> = { [start]: 0 };
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    for (const next of links.get(here) ?? []) {
      if (steps[next] !== undefined) continue;
      steps[next] = steps[here]! + 1;
      queue.push(next);
    }
  }
  return steps;
}
