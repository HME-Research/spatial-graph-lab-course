import type { Museum } from './graph';

// The baseline and every door get a full search allowance, with one deadline per click.
export const moveLimit = 4_000_000;
export const stateLimit = 1_800_000;

// Reuse only numeric storage across trials. State zero stays empty and each new arrival
// overwrites its own slot. The heap, best scores and wide masks are fresh for every graph.
function storage(capacity: number) {
  return {
    room: new Uint8Array(capacity), incoming: new Uint8Array(capacity),
    previous: new Uint32Array(capacity), galleries: new Uint32Array(capacity),
    used: new Int32Array(capacity), repeats: new Uint32Array(capacity),
    revisits: new Uint32Array(capacity), steps: new Uint32Array(capacity),
  };
}

export function circulationBudget(seconds = 10) {
  return { seconds, deadline: performance.now() + seconds * 1000, slots: undefined as ReturnType<typeof storage> | undefined };
}

export function searchStats() {
  return { generated: 0, expanded: 0, peakQueue: 0, retained: 0 };
}

export function circulationNetwork(m: Museum, limit = moveLimit, budget = circulationBudget(),
                                   stats = searchStats(), maxStates = stateLimit) {
  if (m.unreachable.length) return 'Impossible. Unreachable galleries: ' + m.unreachable.join(', ');
  const timeout = `Search incomplete. Elapsed-time limit reached (${budget.seconds} seconds). Minimum unavailable.`;
  const maxMoves = limit;
  if (performance.now() >= budget.deadline) return timeout;
  const bits = new Map(m.galleries.map((id,i) => [id,1 << i]));
  const full = (1 << bits.size) - 1;

  // Use local indices for rooms and edges. Keep the original IDs for the result.
  const ids = [...m.graph.keys()];
  const entrance = ids.indexOf(m.entrance);
  const gallery = ids.map(id => bits.get(id) ?? 0);
  type Move = { room: number, edge: number, bit: bigint };
  const moves = ids.map(() => [] as Move[]);
  m.edges.forEach(({source,target},edge) => {
    const a = ids.indexOf(source), b = ids.indexOf(target);
    const bit = 1n << BigInt(edge);
    moves[a]!.push({room:b,edge,bit});
    moves[b]!.push({room:a,edge,bit});
  });

  // Store states by queue insertion number to avoid a separate object for every arrival.
  // A settled (room, mask) expands once. For each mask the sum of degrees is 2E.
  // This upper bound keeps tiny graphs from allocating the full search storage.
  const edges = m.edges.length;
  const capacity = Math.min(maxStates, limit + 1, 1 + 2 * edges * 2 ** edges);
  // Local indices fit in one byte (20 rooms and at most 190 unordered pairs).
  if (!budget.slots || budget.slots.room.length < capacity) budget.slots = storage(capacity);
  const { room, incoming, previous, galleries, used, repeats, revisits, steps } = budget.slots;
  // One bit per undirected edge. Use arbitrary precision beyond 32 bits.
  const narrow = edges <= 32;
  const wide: bigint[] = [0n];
  const best = ids.map(() => new Map<number | bigint,number>());
  const heap: number[] = [];

  // Prefer repeats, then revisits, then steps. Lower state indices were queued first.
  function earlier(a: number,b: number) {
    return (repeats[a]! - repeats[b]! || revisits[a]! - revisits[b]! || steps[a]! - steps[b]! || a - b) < 0;
  }
  function offer(state: number) {
    let i = heap.length;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!earlier(state, heap[parent]!)) break;
      heap[i] = heap[parent]!;
      i = parent;
    }
    heap[i] = state;
    stats.peakQueue = Math.max(stats.peakQueue, heap.length);
  }

  // Pop the cheapest arrival from the same binary minimum heap.
  function take() {
    const first = heap[0]!;
    const last = heap.pop()!;
    if (!heap.length) return first;
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (heap[child + 1] !== undefined && earlier(heap[child + 1]!, heap[child]!)) child++;
      if (!earlier(heap[child]!, last)) break;
      heap[i] = heap[child]!;
      i = child;
    }
    heap[i] = last;
    return first;
  }

  // State zero starts at the Entrance with no galleries or connections visited.
  room[0] = entrance;
  best[entrance]!.set(narrow ? 0 : 0n,0);
  offer(0);
  stats.generated++;
  stats.retained++;
  let next = 1, popped = 0;
  while (heap.length) {
    // Check periodically, including when removing superseded arrivals.
    if ((popped++ & 2047) === 0 && performance.now() >= budget.deadline) return timeout;
    const current = take();
    const at = room[current]!;
    const mask = narrow ? used[current]! : wide[current]!;
    if (best[at]!.get(mask) !== current) continue;
    // Only a complete return removed from the queue proves optimality.
    if (at === entrance && galleries[current] === full) {
      const counts = new Map<number, number>();
      const visits: Record<number, number> = {};
      for (let s = current; s; s = previous[s]!) {
        const id = m.edges[incoming[s]!]!.id;
        counts.set(id, (counts.get(id) ?? 0) + 1);
        const node = ids[room[s]!]!;
        if (bits.has(node)) visits[node] = (visits[node] ?? 0) + 1;
      }
      return {repeats:repeats[current]!, revisits:revisits[current]!, steps:steps[current]!, counts, visits};
    }
    stats.expanded++;
    for (const move of moves[at]!) {
      if (--limit < 0) return `Search incomplete. Attempted-movement limit reached (${maxMoves.toLocaleString('en-US')}). Minimum unavailable.`;
      if (next >= capacity) return `Search incomplete. Stored-state limit reached (${capacity.toLocaleString('en-US')}). Minimum unavailable.`;
      stats.generated++;
      const g = gallery[move.room]!;
      // Adding an already used edge leaves the mask unchanged in either direction.
      const seen = typeof mask === 'number' ? mask | (1 << move.edge) : mask | move.bit;
      repeats[next] = repeats[current]! + Number(mask === seen);
      revisits[next] = revisits[current]! + Number((galleries[current]! & g) !== 0);
      steps[next] = steps[current]! + 1;
      // Used edges determine all visited galleries. Compare identical room/mask keys only.
      const costs = best[move.room]!;
      const old = costs.get(seen);
      if (old !== undefined && !earlier(next,old)) continue;
      if (old === undefined) stats.retained++;
      costs.set(seen,next);
      room[next] = move.room;
      incoming[next] = move.edge;
      previous[next] = current;
      galleries[next] = galleries[current]! | g;
      if (typeof seen === 'number') used[next] = seen;
      else wide[next] = seen;
      offer(next++);
    }
  }
  return 'No valid closed circulation network.';
}
