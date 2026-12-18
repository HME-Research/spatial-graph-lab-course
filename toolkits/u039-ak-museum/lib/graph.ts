type Room = { id: number, function: string, custom?: Record<string, unknown> };

// Use resolved project values first. Raw saved designs may lack the new field.
export function publicRoom(room: Room, fields = room.custom) {
  if (room.function === 'entrance' || room.function === 'gallery') return true;
  if (fields?.sharedCirculation !== undefined) return fields.sharedCirculation === true;
  return ['atrium', 'corridor', 'landing'].includes(room.function);
}
type Edge = { id: number, source: number, target: number, relationship?: string, custom?: { walkable?: unknown } };
export type Graph = Map<number, Set<number>>;

// Include isolated rooms and count each built connection once in both directions.
export function physicalGraph(design: { nodes: readonly { id: number }[], edges: readonly Edge[] },
                              status: (id: number) => unknown, included: Edge[] = []) {
  const graph: Graph = new Map();
  for (const room of design.nodes) graph.set(room.id, new Set());
  for (const edge of design.edges) {
    // Only an explicit false removes an edge from walking routes.
    if (edge.custom?.walkable === false) continue;
    const result = status(edge.id);
    if (result !== 'direct' && result !== 'routed') continue;
    included.push(edge);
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

// Prepare a stable snapshot for all entrance-based analyses.
export function museum(design: { nodes: readonly Room[], edges: readonly Edge[] },
                       status: (id: number) => unknown) {
  const entrances = design.nodes.filter(room => room.function === 'entrance');
  if (entrances.length !== 1) return 'Use exactly one Entrance.';
  const entrance = entrances[0]!.id;
  const galleries = galleryIds(design.nodes).sort((a, b) => a - b);
  if (!galleries.length) return 'Add a gallery first.';
  if (design.nodes.length > 20) return 'Search unavailable above 20 rooms.';

  // Filter both endpoints before reachability. Depth and area still use the full design.
  const nodes = design.nodes.filter(n => publicRoom(n));
  const ids = new Set(nodes.map(n => n.id));
  const edges: Edge[] = [];
  const ordered = design.edges.filter(e => ids.has(e.source) && ids.has(e.target)).sort((a,b) => a.id - b.id);
  const graph = physicalGraph({ nodes, edges: ordered }, status, edges);
  return snapshot(graph, galleries, entrance, edges);
}

// Baseline distances must be recalculated for every simulated removal.
function snapshot(graph: Graph, galleries: number[], entrance: number, edges: Edge[]) {
  const baseline = bfs(graph, entrance).depth;
  const unreachable = galleries.filter(id => !baseline.has(id));
  const search = repeatedBfs(graph, galleries);
  return { graph, galleries, entrance, edges, search, baseline, unreachable };
}

// Rebuild each trial from the same resolved edges, without editing the design.
export function removeConnection(m: Museum, id: number) {
  const nodes = [...m.graph.keys()].map(id => ({ id }));
  const edges = m.edges.filter(e => e.id !== id);
  const graph = physicalGraph({ nodes, edges }, () => 'direct');
  return snapshot(graph, m.galleries, m.entrance, edges);
}

export type Museum = Exclude<ReturnType<typeof museum>, string>;

// Index galleries first so a closure mask can be checked without copying the graph.
function repeatedBfs(graph: Graph, galleries: number[]) {
  const ids = [...galleries, ...[...graph.keys()].filter(id => !galleries.includes(id))];
  const index = new Map(ids.map((id, i) => [id, i]));
  const neighbours = ids.map(id => [...graph.get(id)!].map(next => index.get(next)!));
  const queue = new Int32Array(ids.length);

  // For exhibition interiors, stop at the last gallery index to exclude common rooms.
  return (start: number, blocked: number, galleryOnly = false) => {
    const depth = new Int32Array(ids.length).fill(-1);
    const limit = galleryOnly ? galleries.length : ids.length;
    queue[0] = index.get(start)!;
    depth[queue[0]!] = 0;
    let length = 1;
    for (let head = 0; head < length; head++) {
      const current = queue[head]!;
      for (const next of neighbours[current]!) {
        if (next >= limit || (blocked & (1 << next)) || depth[next] !== -1) continue;
        depth[next] = depth[current]! + 1;
        queue[length++] = next;
      }
    }
    return { depth, reached: length };
  };
}
