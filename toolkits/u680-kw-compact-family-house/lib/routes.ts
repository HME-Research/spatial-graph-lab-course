// The same search works on stored links and temporary door proposals.
type Link = { source: number; target: number };
type Room = { id: number; function: string };

export function depths(links: readonly Link[], start: number, blocked = new Set<number>()) {
  // Mark a room as soon as it joins the queue.
  const distance = new Map([[start, 0]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    // Read both directions of every incident link.
    const here = queue[head]!;
    for (const { source, target } of links) {
      if (source !== here && target !== here) continue;
      const next = source === here ? target : source;
      // An earlier visit already found a shortest route.
      if (blocked.has(next) || distance.has(next)) continue;
      distance.set(next, distance.get(here)! + 1);
      queue.push(next);
    }
  }
  return distance;
}

export function survey(rooms: readonly Room[], links: readonly Link[], shared: Set<number>) {
  const beds = rooms.filter(r => r.function === 'bedroom');
  const blocked: number[] = [];
  const missing: number[] = [];
  const steps: Record<number, number> = {};
  let total = 0;
  // Private bathrooms cannot be destinations or shortcuts in either test.
  const reserved = rooms.filter(r => r.function === 'bathroom' && !shared.has(r.id)).map(r => r.id);
  const nearest = (d: Map<number, number>) => Math.min(...Array.from(shared, id => d.get(id) ?? Infinity));
  for (const bed of beds) {
    // Search from this bedroom with every other bedroom excluded.
    const skip = new Set([...reserved, ...beds.map(r => r.id)]);
    skip.delete(bed.id);
    const length = nearest(depths(links, bed.id, skip));
    if (Number.isFinite(length)) {
      steps[bed.id] = length;
      total += length;
      continue;
    }
    // Restore bedrooms to distinguish a privacy conflict from a missing route.
    const fallback = nearest(depths(links, bed.id, new Set(reserved)));
    if (Number.isFinite(fallback)) blocked.push(bed.id);
    else missing.push(bed.id);
  }
  return { steps, blocked, missing, total, count: beds.length, served: Object.keys(steps).length };
}
