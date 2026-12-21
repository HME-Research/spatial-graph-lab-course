type Link = { source: number; target: number }

// Walk both ways through Access and Open links, skipping a closed room.
export function depths(edges: readonly Link[], start: number, closed?: number) {
  const links = new Map<number, number[]>()
  for (const { source: a, target: b } of edges) {
    if (a === closed || b === closed) continue
    if (!links.has(a)) links.set(a, [])
    if (!links.has(b)) links.set(b, [])
    links.get(a)!.push(b)
    links.get(b)!.push(a)
  }
  // Visit each room once, in order of increasing distance.
  const distance = new Map([[start, 0]])
  const queue = [start]
  for (const room of queue) {
    for (const next of links.get(room) ?? []) {
      if (distance.has(next)) continue
      distance.set(next, distance.get(room)! + 1)
      queue.push(next)
    }
  }
  return distance
}

// Count only previously reachable rooms, excluding the closed room itself.
export function losses(edges: readonly Link[], start: number, trials: number[]) {
  const baseline = depths(edges, start)
  const values: Record<number, number> = {}
  let total = 0
  for (const room of trials) {
    if (room === start || !baseline.has(room)) continue
    // Subtract the closed room so only secondary losses count.
    const loss = baseline.size - 1 - depths(edges, start, room).size
    values[room] = loss
    total += loss
  }
  return { values, total, baseline }
}
