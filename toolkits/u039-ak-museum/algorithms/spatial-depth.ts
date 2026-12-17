import { defineDesignAnalysis } from '@student-api';
import { physicalGraph, bfs } from '../lib/graph';

export default defineDesignAnalysis({
  id: 'spatial-depth',
  label: '01 Spatial Depth',
  inputs: [{ kind: 'node', label: 'Starting space' }],
  uses: { edgeFields: ['walkable'] },
  run(ctx) {
    // Count each walkable direct or routed connection as one step.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const start = ctx.inputs[0];
    if (start === undefined || !graph.has(start)) return { kind: 'analysis', text: 'Select a starting space.' };
    const { depth } = bfs(graph, start);
    // Name every room tied for the greatest reachable depth.
    const maximum = Math.max(...depth.values());
    const deepest = ctx.design.nodes.filter(room => depth.get(room.id) === maximum)
      .map(room => (ctx.functions.find(f => f.id === room.function)?.label ?? room.function) + ' ' + room.id);
    const description = 'Deepest (' + maximum + ' steps) ' + deepest.join(', ');
    const missing = '. Unreachable ' + (graph.size - depth.size);
    return {
      kind: 'analysis', nodeValues: Object.fromEntries(depth),
      text: description.slice(0, 300 - missing.length) + missing,
    };
  },
});
