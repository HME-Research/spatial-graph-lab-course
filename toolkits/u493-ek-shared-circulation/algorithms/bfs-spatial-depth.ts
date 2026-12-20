import { defineDesignAnalysis } from '@student-api';
import { bfs } from '../lib/bfs';

// Let the user choose a starting room in Analyse > Node.
export default defineDesignAnalysis({
  id: 'bfs-spatial-depth',
  label: 'BFS Spatial Depth',
  description: 'Count the fewest connections from the selected room. Each access or open link counts as one step, even if unresolved.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run({ design, inputs, functions }) {
    // Measure depth from the selected room.
    const start = inputs[0];
    if (start === undefined) return { kind: 'analysis', text: 'Select a start room.' };
    const depths = bfs(design, start);
    if (!depths.size) return { kind: 'analysis', text: 'Start room not found.' };

    // Find the maximum among reachable rooms only.
    let maximum = 0;
    for (const depth of depths.values()) maximum = Math.max(maximum, depth);

    // Include every tie and distinguish rooms with the same Function by ID.
    const labels = new Map(functions.map(fn => [fn.id, fn.label]));
    const deepest = design.nodes
      .filter(room => depths.get(room.id) === maximum)
      .map(room => `${labels.get(room.function) ?? room.function} #${room.id}`);

    // Numeric values drive the app's gradient. Unreachable rooms have no entry.
    return {
      kind: 'analysis',
      nodeValues: Object.fromEntries(depths),
      text: [
        `Deepest ${deepest.length === 1 ? 'room' : 'rooms'}: ${deepest.join(', ')}`,
        `Maximum depth: ${maximum}`,
        `Unreachable rooms: ${design.nodes.length - depths.size}`,
      ].join(' · '),
    };
  },
});
