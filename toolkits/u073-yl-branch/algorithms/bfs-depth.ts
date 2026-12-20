import { defineDesignAnalysis } from '@student-api';

export default defineDesignAnalysis({
  id: 'bfs-depth',
  label: 'BFS - Room depth',
  description: 'Minimum connections from the selected room. Unreachable rooms have no value.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  uses: {},
  run(ctx) {
    // Start at zero and visit rooms in the order they are discovered.
    const start = ctx.inputs[0]!;
    const queue = [start];
    const depth: Record<number, number> = { [start]: 0 };
    for (const current of queue) {
      // Each access or open connection counts as one step in either direction.
      for (const edge of ctx.design.edges) {
        if (edge.source !== current && edge.target !== current) continue;
        const next = edge.source === current ? edge.target : edge.source;
        // The first visit gives the shortest distance, even in a loop.
        if (depth[next] !== undefined) continue;
        depth[next] = depth[current]! + 1;
        queue.push(next);
      }
    }
    // Keep all ties and omit unreachable rooms from the colour scale.
    const max = Math.max(...Object.values(depth));
    const deepest = ctx.design.nodes.filter(n => depth[n.id] === max);
    const names = deepest.map(n => n.function + ' ' + n.id).join(', ');
    const missing = ctx.design.nodes.length - queue.length;
    return {
      kind: 'analysis', value: max, nodeValues: depth,
      text: `Deepest: ${names} (${max} steps). Unreachable: ${missing}.`,
    };
  },
});
