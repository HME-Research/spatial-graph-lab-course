import { physicalGraph, bfs, museum } from '../lib/graph.ts';
import { circulationNetwork } from '../lib/edge-search.ts';

// The entrance overlooks Gallery 3 across an atrium. The longer path uses stairs.
const nodes = ['entrance', 'landing', 'gallery', 'gallery'].map((fn, id) => ({
  id, function: fn,
}));
const edges = [
  { id: 1, source: 0, target: 1 },
  { id: 2, source: 1, target: 2, custom: {} },
  { id: 3, source: 2, target: 3, custom: { walkable: true } },
  { id: 4, source: 0, target: 3, relationship: 'open', custom: { walkable: false } },
  { id: 5, source: 0, target: 2, custom: { walkable: true } },
];
const design = { nodes, edges };
const before = JSON.stringify(design);
const status = id => id === 5 ? 'unresolved' : id === 2 ? 'routed' : 'direct';
const graph = physicalGraph(design, status);

// The void cannot shorten the trip in either direction.
if (bfs(graph, 0).depth.get(3) !== 3 || bfs(graph, 3).depth.get(0) !== 3) {
  throw new Error('Expected three walking steps through the staircase.');
}
if (circulationNetwork(museum(design, status)).repeats !== 3) throw new Error('Expected three repeated links.');
if (JSON.stringify(design) !== before) throw new Error('Design or views changed.');

// Without the new field the old direct path and the loop remain.
const legacy = edges.map(({ id, source, target }) => ({ id, source, target }));
const original = physicalGraph({ nodes, edges: legacy }, status);
if (bfs(original, 0).depth.get(3) !== 1 || circulationNetwork(museum({nodes,edges:legacy}, status)).repeats !== 0) {
  throw new Error('Missing Walkable should preserve access.');
}
console.log('Passed walking distance, circulation, design preservation and legacy access.');
