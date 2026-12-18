import type { Museum } from './graph';

type State = {
  room: number, galleries: number, used: bigint, repeats: number, revisits: number, steps: number,
  order: number, previous?: State, edge?: number,
};

export function searchStats() {
  return { generated: 0, expanded: 0, peakQueue: 0, retained: 0 };
}

// Prefer lower costs in research order, then discovery order on sorted edge IDs.
function earlier(a: State, b: State) {
  return (a.repeats - b.repeats || a.revisits - b.revisits || a.steps - b.steps || a.order - b.order) < 0;
}

export function circulationNetwork(m: Museum, limit = 1000000, budget = { work: limit }, stats = searchStats()) {
  if (m.unreachable.length) return 'Impossible. Unreachable galleries: ' + m.unreachable.join(', ');
  const incomplete = 'Search incomplete. Limit reached. Minimum unavailable.';
  const bits = new Map(m.galleries.map((id,i) => [id,1 << i]));
  const full = (1 << bits.size) - 1;

  // One bit per physical edge, shared by both directions, including graphs over 32 edges.
  type Move = { room: number, edge: number, bit: bigint };
  const moves = new Map([...m.graph.keys()].map(id => [id, [] as Move[]]));
  m.edges.forEach(({source,target,id},i) => {
    const bit = 1n << BigInt(i);
    moves.get(source)!.push({room:target, edge:id, bit});
    moves.get(target)!.push({room:source, edge:id, bit});
  });

  // The used edges determine every visited gallery through their endpoints.
  const best = new Map([...moves.keys()].map(id => [id, new Map<bigint, State>()]));
  const heap: State[] = [];
  let retained = 0;
  function offer(state: State) {
    const costs = best.get(state.room)!;
    const old = costs.get(state.used);
    if (old && !earlier(state, old)) return;
    if (!old) {
      retained++;
      stats.retained++;
    }
    costs.set(state.used, state);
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

  // Remove the cheapest state and restore the queue order.
  function take() {
    const first = heap[0]!;
    const last = heap.pop()!;
    if (!heap.length) return first;
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (heap[child + 1] && earlier(heap[child + 1]!, heap[child]!)) child++;
      if (!earlier(heap[child]!, last)) break;
      heap[i] = heap[child]!;
      i = child;
    }
    heap[i] = last;
    return first;
  }

  offer({room:m.entrance, galleries:0, used:0n, repeats:0, revisits:0, steps:0, order:stats.generated++});
  while (heap.length) {
    const current = take();
    if (best.get(current.room)!.get(current.used) !== current) continue;
    // Only the first complete return removed from the queue proves optimality.
    if (current.room === m.entrance && current.galleries === full) {
      const counts = new Map<number, number>();
      const visits: Record<number, number> = {};
      for (let s: State = current; s.previous; s = s.previous) {
        counts.set(s.edge!, (counts.get(s.edge!) ?? 0) + 1);
        if (bits.has(s.room)) visits[s.room] = (visits[s.room] ?? 0) + 1;
      }
      const {repeats, revisits, steps} = current;
      return {repeats, revisits, steps, counts, visits};
    }
    stats.expanded++;
    for (const {room, edge, bit} of moves.get(current.room)!) {
      if (--limit < 0 || --budget.work < 0 || retained >= 300000) return incomplete;
      const gallery = bits.get(room) ?? 0;
      offer({room, edge, previous:current, order:stats.generated++, steps:current.steps+1,
        galleries:current.galleries | gallery, used:current.used | bit,
        revisits:current.revisits + Number((current.galleries & gallery) !== 0),
        repeats:current.repeats + Number((current.used & bit) !== 0n)});
    }
  }
  return 'No valid closed circulation network.';
}
