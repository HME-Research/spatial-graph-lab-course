import { defineDesignAnalysis } from '@student-api';

/**
 * Steps from a room: a design analysis with one node input, so it appears in Analyse › Node.
 *
 * It runs a breadth-first search (BFS) from the selected room: first the rooms joined to it by a
 * relationship (Access or Open) are 1 step away, then the rooms joined to those are 2 steps away,
 * and so on. Every room is coloured by its number of steps (a colour gradient). Rooms that cannot
 * be reached get no value. The text names the deepest room(s) and counts the unreachable rooms.
 *
 * It names no Function id and reads no custom field, so it needs no `uses`.
 */
export default defineDesignAnalysis({
  id: 'steps-from-room',
  label: 'Steps from a room',
  description: 'Breadth-first search: colours every room by how many connections it is from the selected room. Unreachable rooms get no value.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run(ctx) {
    const { nodes, edges } = ctx.design;
    const start = ctx.inputs[0]!;

    // A room's name for the text, e.g. "Bedroom 3", using the Function's label.
    const labels = new Map(ctx.functions.map((fn) => [fn.id, fn.label] as const));
    const nameOf = (id: number): string => {
      const room = nodes.find((n) => n.id === id);
      return `${room ? labels.get(room.function) ?? room.function : 'Room'} ${id}`;
    };

    // For every room, the rooms joined to it by a relationship (both directions).
    const joined = new Map<number, number[]>();
    for (const room of nodes) joined.set(room.id, []);
    for (const edge of edges) {
      joined.get(edge.source)?.push(edge.target);
      joined.get(edge.target)?.push(edge.source);
    }

    // BFS: the start room is 0 steps away; visit rooms in the order they were found.
    const steps = new Map<number, number>([[start, 0]]);
    const queue: number[] = [start];
    for (let i = 0; i < queue.length; i += 1) {
      const current = queue[i]!;
      for (const next of joined.get(current) ?? []) {
        // Each room is visited once, so the loop always ends.
        if (steps.has(next)) continue;
        steps.set(next, steps.get(current)! + 1);
        queue.push(next);
      }
    }

    // One value per room: its number of steps, or null (no value) when it cannot be reached.
    const nodeValues: Record<number, number | null> = {};
    for (const room of nodes) nodeValues[room.id] = steps.get(room.id) ?? null;

    // The deepest room(s): the largest number of steps.
    const deepest = Math.max(...steps.values());
    const deepestRooms = [...steps.keys()].filter((id) => steps.get(id) === deepest).sort((a, b) => a - b);
    const unreachable = nodes.length - steps.size;

    // The text: the deepest room(s) with their steps, then how many rooms cannot be reached.
    const deepText = deepest === 0
      ? `${nameOf(start)} is joined to no other room.`
      : `Deepest: ${deepestRooms.map(nameOf).join(', ')} (${deepest} step${deepest === 1 ? '' : 's'} from ${nameOf(start)}).`;
    const unreachableText = `${unreachable} room${unreachable === 1 ? '' : 's'} cannot be reached.`;
    return {
      kind: 'analysis',
      value: deepest,
      text: `${deepText} ${unreachableText}`,
      highlightNodes: deepestRooms,
      nodeValues,
    };
  },
});
