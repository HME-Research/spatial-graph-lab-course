import { defineDesignAnalysis } from '@student-api';
import { depths, movement } from '../lib/movement';

export default defineDesignAnalysis({
  id: 'spatial-depth',
  label: '01 — Spatial Depth (BFS)',
  inputs: [{ kind: 'node', label: 'Start room' }],
  uses: { edgeFields: ['walkable'] },
  run(ctx) {
    // Colour reachable rooms by depth and highlight all deepest rooms.
    const graph = movement(ctx);
    const start = ctx.inputs[0];
    if (start === undefined || !graph.has(start)) return { kind: 'analysis', text: 'Select a room.' };
    const distances = depths(graph, start);
    const value = Math.max(...distances.values());
    const highlightNodes = [...distances.keys()].filter(id => distances.get(id) === value);
    const names = highlightNodes.length <= 8 ? highlightNodes.join(', ') : highlightNodes.length + ' highlighted';
    return { kind: 'analysis', value, highlightNodes, nodeValues: Object.fromEntries(distances),
      text: `Deepest at ${value} steps: ${names}. Unreachable: ${graph.size - distances.size}.` };
  },
});
