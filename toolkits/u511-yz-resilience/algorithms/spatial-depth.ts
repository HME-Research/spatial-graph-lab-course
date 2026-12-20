import { defineGraphAlgorithm } from '@student-api';
import { connections, distances } from '../lib/distances';

export default defineGraphAlgorithm({
  id: 'spatial-depth',
  label: 'Spatial Depth (BFS)',
  description: 'Select a starting node. Colours show minimum steps. Unreachable nodes have no score.',
  inputs: [{ kind: 'node', label: 'Start node' }],
  run({ graph, inputs }) {
    // Leave disconnected nodes out of the numeric colour scale.
    const start = inputs[0];
    if (start === undefined || !graph.nodes.length) return { kind: 'analysis', text: 'Select a starting node.' };
    const steps = distances(connections(graph), start);
    if (!steps.size) return { kind: 'analysis', text: 'Start node not found.' };

    // Report all ties in numeric order.
    const maximum = Math.max(...steps.values());
    const farthest = [...steps.keys()].filter(id => steps.get(id) === maximum).sort((a, b) => a - b);
    return {
      kind: 'analysis',
      nodeValues: Object.fromEntries(steps),
      value: maximum,
      text: `Farthest IDs: ${farthest.join(', ')}. Maximum: ${maximum} steps. Unreachable: ${graph.nodes.length - steps.size}.`,
    };
  },
});
