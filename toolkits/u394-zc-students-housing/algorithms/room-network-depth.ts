import { defineGraphAlgorithm } from '@student-api';

// Measure how many room-to-room connections each room is from a chosen start.
export default defineGraphAlgorithm({
  id: 'room-network-depth',
  label: 'Room network depth (BFS)',
  description: 'Shows the number of room connections from a selected start room and highlights the deepest rooms.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run({ graph, inputs }) {
    // Read the room chosen in the Analyse panel.
    const start = inputs[0]!;

    // Make a list of neighbours for every room.
    const adjacency = new Map<number, number[]>();
    for (const node of graph.nodes) adjacency.set(node.id, []);
    for (const edge of graph.edges) {
      adjacency.get(edge.source)?.push(edge.target);
      adjacency.get(edge.target)?.push(edge.source);
    }

    // Visit rooms in increasing number of connections from the start.
    const distances = new Map<number, number>([[start, 0]]);
    const queue = [start];
    let head = 0;
    while (head < queue.length) {
      const room = queue[head]!;
      const nextDistance = distances.get(room)! + 1;
      for (const neighbour of adjacency.get(room) ?? []) {
        if (distances.has(neighbour)) continue;
        distances.set(neighbour, nextDistance);
        queue.push(neighbour);
      }
      head += 1;
    }

    // Give every reachable room its distance for the colour display.
    const nodeValues: Record<number, number> = {};
    let deepestDistance = 0;
    for (const [room, distance] of distances) {
      nodeValues[room] = distance;
      if (distance > deepestDistance) deepestDistance = distance;
    }

    // Find all rooms at the greatest distance and count unreachable rooms.
    const deepestRooms = [...distances]
      .filter(([, distance]) => distance === deepestDistance)
      .map(([room]) => room);
    const unreachableCount = graph.nodes.length - distances.size;
    const roomWord = deepestRooms.length === 1 ? 'room' : 'rooms';
    const stepWord = deepestDistance === 1 ? 'step' : 'steps';
    const text = `Farthest ${roomWord} ${deepestRooms.map((id) => `#${id}`).join(', ')} (${deepestDistance} ${stepWord}); ${unreachableCount} unreachable.`;

    // Colour reachable rooms by distance and highlight the deepest rooms.
    return {
      kind: 'analysis',
      text,
      highlightNodes: deepestRooms,
      nodeValues,
    };
  },
});
