import { defineDesignAnalysis } from '@student-api';
import { depths } from '../lib/routes';

export default defineDesignAnalysis({
  id: 'room-depth', label: 'Room depth (BFS)',
  description: 'Select a room to measure the fewest links to every other room.',
  uses: { nodeFields: ['roomName'] },
  inputs: [{ kind: 'node', label: 'Start room' }],
  run({ design, inputs }) {
    const start = inputs[0];
    if (start === undefined || !design.nodes.some(n => n.id === start))
      return { kind: 'analysis', text: 'Choose a start room.' };
    // Search every link, including those through bedrooms.
    const d = depths(design.edges, start);
    const max = Math.max(...d.values());
    // Name every room at the maximum reachable depth.
    const names = design.nodes.filter(n => d.get(n.id) === max).map(n => {
      const name = n.custom.roomName;
      return (typeof name === 'string' && name.trim() ? name.trim() : n.function) + ' #' + n.id;
    });
    // Omitted keys receive no value in the app.
    return { kind: 'analysis', value: max, nodeValues: Object.fromEntries(d),
      text: 'Deepest: ' + names.join(', ') + ' | Unreachable: ' + (design.nodes.length - d.size) };
  },
});
