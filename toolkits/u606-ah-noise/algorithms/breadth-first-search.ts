import { defineDesignAnalysis } from '@student-api';
import { adjacency, breadthFirst } from '../lib/noise';

export default defineDesignAnalysis({
  id: 'breadth-first-search',
  label: 'Breadth-first search',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run({ design, functions, inputs }) {
    // Start at the selected room and number all reachable rooms.
    const links = adjacency(design.nodes, design.edges);
    const start = inputs[0];
    if (start === undefined || !links.has(start)) return { kind: 'analysis', text: 'Select a start room.' };
    const { distance } = breadthFirst(links, start);

    // Name every deepest room and leave unreachable rooms without a value.
    const deepest = Math.max(...distance.values());
    const labels = new Map(functions.map(fn => [fn.id, fn.label]));
    const names = design.nodes.filter(room => distance.get(room.id) === deepest)
      .map(room => `${labels.get(room.function) ?? room.function} #${room.id}`);
    return {
      kind: 'analysis',
      nodeValues: Object.fromEntries(distance),
      text: `Deepest at ${deepest} steps: ${names.join(', ')}. Unreachable rooms: ${links.size - distance.size}.`,
    };
  },
});
