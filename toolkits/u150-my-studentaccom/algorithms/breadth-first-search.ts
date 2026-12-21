import { defineDesignAnalysis } from '@student-api';
import { stepsFrom } from '../lib/bfs';

/**
 * Steps from a room: breadth-first search (BFS). Pick a start room; every room shows how many
 * doors away it is. Rooms that cannot be reached show no value.
 */
export default defineDesignAnalysis({
  id: 'breadth-first-search',
  label: 'Steps from a room (BFS)',
  description:
    'Pick a start room. Every room shows how many doors away it is, as a colour gradient. Rooms that cannot be reached show no value.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  uses: { edgeFields: ['closedOff'] },
  run(ctx) {
    // 1. Count the steps from the start room to every room that can be reached (lib/bfs.ts).
    const start = ctx.inputs[0]!;
    const steps = stepsFrom([start], ctx.design.edges);

    // 2. The largest number of steps is the depth of the deepest room(s).
    const deepest = Math.max(...steps.values());

    // 3. Rooms the search never found cannot be reached.
    const unreachable = ctx.design.nodes.length - steps.size;

    // 4. Name rooms by their Function and id, for example "Ensuite 7".
    const label = new Map(ctx.functions.map((f) => [f.id, f.label]));
    const nameOf = (id: number) => {
      const fn = ctx.design.nodes.find((room) => room.id === id)!.function;
      return `${label.get(fn) ?? fn} ${id}`;
    };
    const deepestRooms = [...steps.keys()].filter((id) => steps.get(id) === deepest);

    // 5. Show the steps as colours and write the answer.
    const reach = unreachable === 0 ? 'Every room can be reached.' : `${unreachable} room(s) cannot be reached.`;
    const depth =
      deepest === 0
        ? `No other room can be reached from ${nameOf(start)}.`
        : `Deepest from ${nameOf(start)}: ${deepestRooms.map(nameOf).join(', ')} (${deepest} step${deepest === 1 ? '' : 's'}).`;
    return {
      kind: 'analysis',
      value: deepest,
      text: `${depth} ${reach}`,
      nodeValues: Object.fromEntries(steps),
    };
  },
});
