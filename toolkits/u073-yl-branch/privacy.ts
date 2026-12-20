type Room = { id: number; function: string };
type Link = { source: number; target: number };

// Compare ordinary reachability with routes that avoid all private rooms.
export function audit<T extends Room>(rooms: readonly T[], edges: readonly Link[], level: (id: number) => unknown) {
  const starts = rooms.filter(r => r.function === 'entrance');
  if (starts.length !== 1 || level(starts[0]!.id) !== '0 Public') return null;
  const start = starts[0]!.id;
  const shared = rooms.filter(r => level(r.id) === '1 Shared');

  // Expand each room once, in order of distance from the entrance.
  function reach(avoidPrivate: boolean) {
    const queue = [start];
    const seen = new Set(queue);
    for (const id of queue) {
      for (const e of edges) {
        if (e.source !== id && e.target !== id) continue;
        const next = e.source === id ? e.target : e.source;
        if (seen.has(next)) continue;
        if (avoidPrivate && !['0 Public', '1 Shared'].includes(String(level(next)))) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    return seen;
  }
  const all = reach(false);
  const safe = reach(true);
  // Disconnected rooms are a separate access problem.
  const conflicts = shared.filter(r => all.has(r.id) && !safe.has(r.id));
  const isolated = shared.filter(r => !all.has(r.id));
  return { safe, shared, conflicts, isolated };
}

