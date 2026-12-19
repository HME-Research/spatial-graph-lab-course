import { defineGraphAlgorithm, neighbours } from '@student-api';

export default defineGraphAlgorithm({
  id: 'depth', label: 'Room depth • BFS',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run({ graph, inputs }) {
    const start = inputs[0];
    if (start == null) return { kind: 'analysis', text: 'Select a room.' };
    // Mark rooms when they first enter the queue.
    const queue = [start];
    const depth: Record<number, number> = { [start]: 0 };
    for (const current of queue) {
      for (const next of neighbours(graph, current)) {
        if (next in depth) continue;
        depth[next] = depth[current]! + 1;
        queue.push(next);
      }
    }
    // Omit unreachable rooms from the colour scale.
    const maximum = depth[queue[queue.length - 1]!]!;
    const deepest = queue.filter(id => depth[id] === maximum);
    return { kind: 'analysis', nodeValues: depth, value: maximum,
      text: 'Deepest IDs ' + deepest.join(', ') + ' · unreachable ' + (graph.nodes.length - queue.length) };
  },
});
