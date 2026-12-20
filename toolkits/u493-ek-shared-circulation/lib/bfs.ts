// Only room IDs and links are needed, even for a proposed layout.
export type RoomGraph = {
  nodes: readonly { id: number }[];
  edges: readonly { source: number; target: number }[];
};

// Find shortest step counts without changing the design or entering an excluded room.
export function bfs(design: RoomGraph, start: number, excluded?: number | ReadonlySet<number>) {
  const blocked = typeof excluded === 'number' ? new Set([excluded]) : excluded;
  // Build a local list of neighbours for each available room.
  const neighbours = new Map<number, number[]>();
  for (const room of design.nodes) {
    if (!blocked?.has(room.id)) neighbours.set(room.id, []);
  }

  // Both access and open relationships allow travel in either direction.
  for (const { source, target } of design.edges) {
    if (!neighbours.has(source) || !neighbours.has(target)) continue;
    neighbours.get(source)?.push(target);
    neighbours.get(target)?.push(source);
  }

  // Record the start at depth zero unless it is missing or excluded.
  const depths = new Map<number, number>();
  if (!neighbours.has(start)) return depths;
  depths.set(start, 0);
  const queue = [start];

  // Read the queue from the front and append each newly discovered room once.
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]!;
    for (const next of neighbours.get(current)!) {
      if (depths.has(next)) continue;
      depths.set(next, depths.get(current)! + 1);
      queue.push(next);
    }
  }
  return depths;
}
