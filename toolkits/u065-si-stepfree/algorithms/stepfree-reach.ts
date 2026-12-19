import { defineDesignAnalysis } from '@student-api';

/**
 * Step-free reach: can a wheelchair user reach every room that needs to be reachable?
 *
 * Starts at the Entrance room(s) and runs a breadth-first search that follows ONLY relationships
 * with Step-free = yes. Every room with Access need = yes is then marked "reachable" (found) or
 * "blocked" (not found); rooms without an access need are marked "no access need".
 * Blocked rooms are highlighted, and the text lists them.
 */
export default defineDesignAnalysis({
  id: 'stepfree-reach',
  label: 'Step-free reach',
  description:
    'From the Entrance, follows only step-free relationships. Rooms with an access need are marked reachable or blocked; blocked rooms are highlighted and listed.',
  inputs: [],
  uses: { functions: ['entrance'], nodeFields: ['roomName', 'accessNeed'], edgeFields: ['stepFree'] },
  run(ctx) {
    // Step 1: find the start room(s): every room whose Function is Entrance.
    const entrances = ctx.design.nodes.filter((room) => room.function === 'entrance').map((room) => room.id);
    if (entrances.length === 0) {
      return { kind: 'analysis', text: 'No Entrance room found: give one room the Function Entrance.' };
    }

    // Step 2: list each room's step-free neighbours (only relationships with Step-free = yes, both directions).
    const neighbours = new Map<number, number[]>();
    for (const room of ctx.design.nodes) neighbours.set(room.id, []);
    for (const edge of ctx.design.edges) {
      if (edge.custom.stepFree === false) continue;
      neighbours.get(edge.source)!.push(edge.target);
      neighbours.get(edge.target)!.push(edge.source);
    }

    // Step 3: give each entrance 0 steps and put it in the queue.
    const steps: Record<number, number> = {};
    const queue: number[] = [];
    for (const id of entrances) {
      steps[id] = 0;
      queue.push(id);
    }

    // Step 4: is the queue empty? If yes, the search is finished (go to step 8).
    while (queue.length > 0) {
      // Step 5: take the first room out of the queue.
      const current = queue.shift()!;

      for (const next of neighbours.get(current)!) {
        // Step 6: for each step-free neighbour: does it already have steps? If yes, skip it.
        if (steps[next] === undefined) {
          // Step 7: otherwise give it this room's steps + 1 and add it to the end of the queue.
          steps[next] = steps[current]! + 1;
          queue.push(next);
        }
      }
    }

    // Step 8: mark each room: Access need = yes and reached → "reachable"; Access need = yes and
    // not reached → "blocked"; Access need = no → "no access need".
    const status: Record<number, string> = {};
    const reachable: number[] = [];
    const blocked: number[] = [];
    for (const room of ctx.design.nodes) {
      if (room.custom.accessNeed !== true) {
        status[room.id] = 'no access need';
      } else if (steps[room.id] !== undefined) {
        status[room.id] = 'reachable';
        reachable.push(room.id);
      } else {
        status[room.id] = 'blocked';
        blocked.push(room.id);
      }
    }

    // Step 9: count the rooms with an access need, and how many of them are reachable.
    const needed = reachable.length + blocked.length;

    // Step 10: colour each room by its mark, highlight the blocked rooms and show the text.
    const blockedNames = blocked.map((id) => nameOf(ctx, id)).join(', ');
    const text =
      blocked.length === 0
        ? `All ${needed} rooms with an access need are reachable step-free.`
        : `${reachable.length} of ${needed} rooms reachable step-free. Blocked: ${blockedNames}.`;
    return {
      kind: 'analysis',
      value: blocked.length,
      text,
      nodeValues: status,
      highlightNodes: blocked,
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
