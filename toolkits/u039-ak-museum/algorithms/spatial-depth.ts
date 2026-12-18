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
    const deepest = ctx.design.nodes.filter(room => depth.get(room.id) === maximum);
    const label = (room: typeof deepest[number]) =>
      ctx.functions.find(f => f.id === room.function)?.label ?? room.function;
    const heading = [
      `Maximum Depth: ${maximum} ${maximum === 1 ? 'step' : 'steps'}`,
      `Unreachable Rooms: ${graph.size - depth.size}`,
      'Deepest Rooms: ',
    ].join('\u2028');
    let summary = heading + deepest.map(room => label(room) + ' ' + room.id).join(', ');
    // For long ties, name each Function once so the room IDs still fit.
    if (summary.length > 300) {
      const names = [...new Set(deepest.map(label))];
      summary = heading + names.map(name => name + ' ' +
        deepest.filter(room => label(room) === name).map(room => room.id).join(', ')).join(' · ');
    }
    return {
      kind: 'analysis', value: maximum, nodeValues: Object.fromEntries(depth),
      text: summary.length <= 300 ? summary : summary.slice(0, 299) + '…',
    };
  },
});
