type Room = { id: number, function: string };
type Edge = { id: number, source: number, target: number, custom?: { walkable?: unknown } };
export type Graph = Map<number, Set<number>>;

// Include isolated rooms and count each built connection once in both directions.
export function physicalGraph(design: { nodes: readonly Room[], edges: readonly Edge[] },
                              status: (id: number) => unknown) {
  const graph: Graph = new Map();
  for (const room of design.nodes) graph.set(room.id, new Set());
  for (const edge of design.edges) {
    // Only an explicit false removes an edge from walking routes.
    if (edge.custom?.walkable === false) continue;
    const result = status(edge.id);
    if (result !== 'direct' && result !== 'routed') continue;
    graph.get(edge.source)?.add(edge.target);
    graph.get(edge.target)?.add(edge.source);
  }
  return graph;
}

// Only exhibition rooms are gallery destinations.
export function galleryIds(nodes: readonly Room[]) {
  return nodes.filter(room => room.function === 'gallery').map(room => room.id);
}

// BFS visits one depth at a time. Missing entries mean unreachable.
export function bfs(graph: Graph, start: number) {
  const depth = new Map([[start, 0]]);
  const paths = new Map([[start, 1]]);
  const queue = [start];
  for (const current of queue) {
    const nextDepth = depth.get(current)! + 1;
    for (const next of graph.get(current)!) {
      // Queue each space once, on first discovery.
      if (!depth.has(next)) {
        depth.set(next, nextDepth);
        paths.set(next, 0);
        queue.push(next);
      }
      // Every predecessor one level closer contributes its shortest paths.
      if (depth.get(next) === nextDepth) {
        paths.set(next, paths.get(next)! + paths.get(current)!);
      }
    }
  }
  return { depth, paths };
}
