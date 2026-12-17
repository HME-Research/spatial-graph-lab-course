import { physicalGraph, bfs, galleryIds } from '../lib/graph.ts';
import { circulation } from '../lib/circulation.ts';

// The entrance overlooks Gallery 3 across an atrium. The longer path uses stairs.
const nodes = ['entrance', 'landing', 'gallery', 'gallery'].map((fn, id) => ({
  id, function: fn, custom: { visibleSpaces: id === 0 ? '3' : '' },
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
const galleries = galleryIds(nodes);

// The void cannot shorten either direction or complete a return route.
if (bfs(graph, 0).depth.get(3) !== 3 || bfs(graph, 3).depth.get(0) !== 3) {
  throw new Error('Expected three walking steps through the staircase.');
}
if (circulation(graph, galleries, 0).count !== 0) throw new Error('Unexpected return route.');
if (JSON.stringify(design) !== before) throw new Error('Design or views changed.');

// Without the new field the old direct path and both gallery orders remain.
const legacy = edges.map(({ id, source, target }) => ({ id, source, target }));
const original = physicalGraph({ nodes, edges: legacy }, status);
if (bfs(original, 0).depth.get(3) !== 1 || circulation(original, galleries, 0).count !== 2) {
  throw new Error('Missing Walkable should preserve access.');
}
console.log('Passed walking distance, circulation, design preservation and legacy access.');
