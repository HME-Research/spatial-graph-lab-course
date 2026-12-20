import { defineGraphAlgorithm } from '@student-api';

export default defineGraphAlgorithm({
  id: 'room-depth',
  label: 'Room depth',
  description: 'Colours rooms by the fewest connections from the selected start room.',
  inputs: [{ kind: 'node', label: 'Start' }],

  run({ graph, inputs }) {
    const start = inputs[0]!;

    // List the rooms directly connected to each room, in both directions.
    const connected = new Map<number, number[]>();
    for (const { id } of graph.nodes) connected.set(id, []);
    for (const { source, target } of graph.edges) {
      connected.get(source)!.push(target);
      connected.get(target)!.push(source);
    }

    // Visit rooms in order of increasing distance, starting at zero.
    const queue = [start];
    const nodeValues: Record<number, number> = { [start]: 0 };
    for (let i = 0; i < queue.length; i++) {
      const room = queue[i]!;
      for (const next of connected.get(room)!) {
        if (nodeValues[next] === undefined) {
          nodeValues[next] = nodeValues[room]! + 1;
          queue.push(next);
        }
      }
    }

    // The final distance is the greatest, and every room at that depth is tied.
    const depth = nodeValues[queue[queue.length - 1]!]!;
    const deepest = queue.filter(room => nodeValues[room] === depth);
    const unreachable = graph.nodes.length - queue.length;
    const summary = `Depth ${depth}: rooms ${deepest.join(', ')} | Unreachable: ${unreachable}`;

    // If the IDs exceed the app's text limit, highlight every tied room.
    if (summary.length > 300) {
      return {
        kind: 'analysis',
        nodeValues,
        text: `Depth ${depth}: ${deepest.length} tied rooms highlighted | Unreachable: ${unreachable}`,
        highlightNodes: deepest,
      };
    }

    return { kind: 'analysis', nodeValues, text: summary };
  },
});
