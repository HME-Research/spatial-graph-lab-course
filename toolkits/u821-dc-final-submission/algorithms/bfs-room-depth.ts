import { defineDesignAnalysis } from '@student-api';
import { isOpenLink } from '../lib/collective-access';

export default defineDesignAnalysis({
  id: 'bfs-room-depth',
  label: 'BFS Room Depth',
  description: 'Counts the fewest steps from the selected room along Access and Open connections whose Door status is open. Colour by this analysis to see the depth gradient.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run({ design, inputs, functions }) {
    // Build a list of neighbours for each room. Every open connection works both ways.
    const neighbours = new Map(design.nodes.map(room => [room.id, [] as number[]]));
    for (const edge of design.edges.filter(isOpenLink)) {
      neighbours.get(edge.source)!.push(edge.target);
      neighbours.get(edge.target)!.push(edge.source);
    }

    // Visit rooms in order of distance and record each room only once.
    const start = inputs[0]!;
    const queue = [start];
    const depths = new Map([[start, 0]]);
    for (const room of queue) {
      for (const next of neighbours.get(room)!) {
        if (depths.has(next)) continue;
        depths.set(next, depths.get(room)! + 1);
        queue.push(next);
      }
    }

    // Report all rooms tied for greatest depth and omit values for unreachable rooms.
    const deepest = depths.get(queue[queue.length - 1]!)!;
    const labels = new Map(functions.map(fn => [fn.id, fn.label]));
    const rooms = design.nodes.filter(room => depths.get(room.id) === deepest);
    const names = rooms.map(room => `${labels.get(room.function) ?? room.function} #${room.id}`);
    return {
      kind: 'analysis',
      text: `Deepest (${deepest} steps): ${names.join(', ')}. Unreachable: ${design.nodes.length - depths.size}.`,
      nodeValues: Object.fromEntries(depths),
    };
  },
});
