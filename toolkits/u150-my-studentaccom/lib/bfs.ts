/** A door or opening between two rooms, as far as walking is concerned. */
interface Door {
  readonly source: number;
  readonly target: number;
  readonly custom: { readonly [key: string]: unknown };
}

/**
 * Breadth-first search: how many doors away every room is from the start room(s).
 * Rooms are checked in the order they are found (a queue), so all rooms 1 step away come before
 * all rooms 2 steps away, and the first time a room is found is always the shortest way.
 * Rooms that cannot be reached are not in the answer. Doors marked "closed off" are skipped.
 *
 * `canWalkThrough` (optional) says which rooms the walk may continue through.
 */
export function stepsFrom(
  starts: readonly number[],
  doors: readonly Door[],
  canWalkThrough: (roomId: number) => boolean = () => true,
): Map<number, number> {
  // Every start room is 0 steps away, and waits in the queue.
  const steps = new Map<number, number>();
  const queue: number[] = [];
  for (const start of starts) {
    steps.set(start, 0);
    queue.push(start);
  }

  // Take the rooms out of the queue one by one; new rooms join at the end.
  for (let i = 0; i < queue.length; i++) {
    const room = queue[i]!;
    // The walk stops in this room: do not look at its doors.
    if (!canWalkThrough(room)) continue;

    for (const door of doors) {
      // Skip doors that are closed off or belong to other rooms.
      if (door.custom.closedOff === true) continue;
      if (door.source !== room && door.target !== room) continue;
      // The room on the other side: one step further, if it was not found before.
      const next = door.source === room ? door.target : door.source;
      if (steps.has(next)) continue;
      steps.set(next, steps.get(room)! + 1);
      queue.push(next);
    }
  }
  return steps;
}
