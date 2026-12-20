import { defineGraphAlgorithm } from '@student-api';

/** Measure the number of relationship steps from a selected room. */
export default defineGraphAlgorithm({
  id: 'circulation-depth',
  label: 'Circulation depth',
  inputs: [{ kind: 'node', label: 'Starting room' }],
  run({ graph, inputs }) {
    const start = inputs[0];
    const distances: Record<number, number | null> = {};
    // Give every room an empty distance and prepare its neighbours.
    const adjacent = new Map<number, number[]>();
    for (const room of graph.nodes) {
      distances[room.id] = null;
      adjacent.set(room.id, []);
    }
    if (start === undefined || !adjacent.has(start)) {
      return { kind: 'analysis', text: 'Select a starting room.' };
    }
    // Treat each relationship as a two-way connection.
    for (const edge of graph.edges) {
      adjacent.get(edge.source)?.push(edge.target);
      adjacent.get(edge.target)?.push(edge.source);
    }
    // Visit one layer at a time so the first distance is the shortest.
    distances[start] = 0;
    let layer = [start];
    let depth = 0;
    while (layer.length > 0) {
      const nextLayer: number[] = [];
      for (const room of layer) {
        for (const neighbour of adjacent.get(room) ?? []) {
          if (distances[neighbour] !== null) continue;
          distances[neighbour] = depth + 1;
          nextLayer.push(neighbour);
        }
      }
      if (nextLayer.length === 0) break;
      depth += 1;
      layer = nextLayer;
    }
    // Report all rooms at the greatest distance and the unreachable count.
    const deepest = graph.nodes.filter((room) => distances[room.id] === depth).map((room) => room.id);
    const unreachable = graph.nodes.filter((room) => distances[room.id] === null).length;
    return {
      kind: 'analysis',
      value: depth,
      text: 'Deepest room(s): ' + deepest.join(', ') + '. Unreachable rooms: ' + unreachable + '.',
      nodeValues: distances,
    };
  },
});
