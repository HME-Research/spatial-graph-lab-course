import { defineDesignAnalysis } from '@student-api';

/**
 * BFS: steps from a room (breadth-first search).
 *
 * The user selects a start room. Every room is coloured by how many steps (relationships) it is
 * from that room; rooms that cannot be reached get no value. The text names the deepest room(s)
 * and says how many rooms cannot be reached. Every relationship counts (Access and Open, with or
 * without a step), in both directions.
 */
export default defineDesignAnalysis({
  id: 'bfs-depth',
  label: 'BFS: steps from a room',
  description:
    'Select a start room. Each room is coloured by its number of steps from it; unreachable rooms show no value. The text names the deepest room(s) and counts unreachable rooms.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  uses: { nodeFields: ['roomName'] },
  run(ctx) {
    // Step 1: read the start room the user selected.
    const start = ctx.inputs[0]!;

    // Step 2: list each room's neighbours (every relationship works in both directions).
    const neighbours = new Map<number, number[]>();
    for (const room of ctx.design.nodes) neighbours.set(room.id, []);
    for (const edge of ctx.design.edges) {
      neighbours.get(edge.source)!.push(edge.target);
      neighbours.get(edge.target)!.push(edge.source);
    }

    // Step 3: give the start room 0 steps and put it in the queue.
    const steps: Record<number, number> = { [start]: 0 };
    const queue: number[] = [start];

    // Step 4: is the queue empty? If yes, the search is finished (go to step 8).
    while (queue.length > 0) {
      // Step 5: take the first room out of the queue.
      const current = queue.shift()!;

      for (const next of neighbours.get(current)!) {
        // Step 6: for each neighbour: does it already have steps? If yes, skip it.
        if (steps[next] === undefined) {
          // Step 7: otherwise give it this room's steps + 1 and add it to the end of the queue.
          steps[next] = steps[current]! + 1;
          queue.push(next);
        }
      }
    }

    // Step 8: rooms with no steps cannot be reached: count them.
    const unreachable = ctx.design.nodes.filter((room) => steps[room.id] === undefined);

    // Step 9: find the largest number of steps and the room(s) that have it.
    const maxSteps = Math.max(...Object.values(steps));
    const deepest = ctx.design.nodes.filter((room) => steps[room.id] === maxSteps).map((room) => room.id);

    // Step 10: colour each room by its steps (unreachable rooms: no value), highlight the deepest
    // room(s) and show the text: the deepest room(s) by name and how many rooms cannot be reached.
    const names = deepest.map((id) => nameOf(ctx, id)).join(', ');
    const deepestText =
      maxSteps === 0 ? 'No other room can be reached.' : `Deepest: ${names} (${maxSteps} ${maxSteps === 1 ? 'step' : 'steps'}).`;
    const unreachableText = `Unreachable: ${unreachable.length} ${unreachable.length === 1 ? 'room' : 'rooms'}.`;

    return {
      kind: 'analysis',
      value: maxSteps,
      text: `From ${nameOf(ctx, start)}: ${deepestText} ${unreachableText}`,
      nodeValues: steps,
      highlightNodes: maxSteps === 0 ? [start] : deepest,
    };
  },
});

/** A room's Name, or its Function and id when it has no name. */
function nameOf(
  ctx: { design: { nodes: readonly { id: number; function: string; custom: Record<string, unknown> }[] }; functions: readonly { id: string; label: string }[] },
  id: number,
): string {
  const room = ctx.design.nodes.find((r) => r.id === id);
  if (!room) return `Room ${id}`;
  const name = room.custom.roomName;
  if (typeof name === 'string' && name.trim() !== '') return name.trim();
  const fn = ctx.functions.find((f) => f.id === room.function);
  return `${fn ? fn.label : room.function} ${id}`;
}
