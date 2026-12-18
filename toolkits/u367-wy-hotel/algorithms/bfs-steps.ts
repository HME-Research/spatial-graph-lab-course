import { defineDesignAnalysis } from '@student-api';
import { bfsSteps, roomName } from '../lib/graph';

/**
 * Steps from a room (BFS): pick a start room; every room shows how many steps away it is, as a
 * colour gradient. Rooms that cannot be reached show no value. The text names the deepest room(s)
 * and says how many rooms cannot be reached.
 */
export default defineDesignAnalysis({
  id: 'bfs-steps',
  label: 'Steps from a room (BFS)',
  description: 'Breadth-first search from the selected room: each room is coloured by its number of steps. Names the deepest room(s) and counts the rooms that cannot be reached.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run(ctx) {
    const start = ctx.inputs[0]!;
    const nodes = ctx.design.nodes;
    const name = (id: number) => roomName(id, nodes, ctx.functions);

    // 1. Walk the graph breadth-first from the start room.
    const { steps } = bfsSteps([start], ctx.design.edges);

    // 2. Give every reached room its number of steps (unreached rooms get no value).
    const nodeValues: Record<number, number> = {};
    for (const [id, s] of steps) nodeValues[id] = s;

    // 3. Find the largest number of steps and the room(s) that have it.
    let deepest = 0;
    for (const s of steps.values()) deepest = Math.max(deepest, s);
    const deepestRooms = [...steps].filter(([, s]) => s === deepest).map(([id]) => id).sort((a, b) => a - b);

    // 4. Count the rooms that the search never reached.
    const unreachable = nodes.length - steps.size;

    // 5. Explain the answer in one line.
    const text = deepest === 0
      ? `No other room can be reached from ${name(start)}; ${unreachable} room(s) cannot be reached.`
      : `From ${name(start)}: deepest ${deepestRooms.map(name).join(', ')} at ${deepest} step(s); ${unreachable} room(s) cannot be reached.`;

    return {
      kind: 'analysis',
      value: deepest,
      text,
      highlightNodes: deepest === 0 ? [start] : deepestRooms,
      nodeValues,
    };
  },
});
