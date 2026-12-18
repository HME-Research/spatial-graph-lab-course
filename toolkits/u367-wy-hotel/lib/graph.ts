/** One relationship, read as a two-way link between two rooms. */
export interface Link {
  readonly source: number;
  readonly target: number;
}

/**
 * Breadth-first search (BFS) from one or more start rooms.
 * Returns the number of steps (edges walked) to every room that can be reached, and for each room
 * the start room it was reached from. Rooms that cannot be reached are not in the maps.
 */
export function bfsSteps(starts: readonly number[], links: readonly Link[]) {
  // List the neighbours of every room (a relationship works both ways).
  const around = new Map<number, number[]>();
  for (const link of links) {
    if (!around.has(link.source)) around.set(link.source, []);
    if (!around.has(link.target)) around.set(link.target, []);
    around.get(link.source)!.push(link.target);
    around.get(link.target)!.push(link.source);
  }
  // Visit neighbours in id order so the result is always the same.
  for (const list of around.values()) list.sort((a, b) => a - b);

  // Every start room is 0 steps away and is its own origin.
  const steps = new Map<number, number>();
  const from = new Map<number, number>();
  const queue: number[] = [];
  for (const start of starts) {
    if (steps.has(start)) continue;
    steps.set(start, 0);
    from.set(start, start);
    queue.push(start);
  }

  // Take rooms from the front of the queue; each unvisited neighbour is one step further.
  for (let head = 0; head < queue.length; head++) {
    const room = queue[head]!;
    for (const next of around.get(room) ?? []) {
      if (steps.has(next)) continue;
      steps.set(next, steps.get(room)! + 1);
      from.set(next, from.get(room)!);
      queue.push(next);
    }
  }
  return { steps, from };
}

/** A room's name for text output: its id and its Function's label, e.g. "6 Dorm room". */
export function roomName(
  id: number,
  nodes: readonly { readonly id: number; readonly function: string }[],
  functions: readonly { readonly id: string; readonly label: string }[],
): string {
  const fn = nodes.find((n) => n.id === id)?.function;
  const label = functions.find((f) => f.id === fn)?.label ?? fn ?? '?';
  return `${id} ${label}`;
}
