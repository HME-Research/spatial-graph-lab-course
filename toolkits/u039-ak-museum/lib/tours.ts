import type { Museum } from './graph';

type State = {
  room: number, mask: number, steps: number, revisits: number,
  previous?: State, order: number,
};

// Dijkstra's search keeps the best cost for each room and visited-gallery set.
export function tour(m: Museum, priority: 'steps' | 'revisits', limit = 200000, budget?: { moves: number }) {
  if (m.unreachable.length) return 'Impossible. Unreachable galleries ' + m.unreachable.join(', ');
  const bits = new Map(m.galleries.map((id, i) => [id, 1 << i]));
  const full = (1 << bits.size) - 1;
  const best = new Map([...m.graph.keys()].map(id => [id, new Map<number, State>()]));
  const heap: State[] = [];
  let order = 0;

  // Resolve equal costs by discovery order on the sorted edges.
  function earlier(a: State, b: State) {
    return (a[priority] - b[priority] || a.steps - b.steps ||
      a.revisits - b.revisits || a.order - b.order) < 0;
  }

  // Insert an improving state into the minimum-cost queue.
  function offer(state: State) {
    const costs = best.get(state.room)!;
    const old = costs.get(state.mask);
    if (old && !earlier(state, old)) return;
    costs.set(state.mask, state);
    let i = heap.length;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (!earlier(state, heap[parent]!)) break;
      heap[i] = heap[parent]!;
      i = parent;
    }
    heap[i] = state;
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

  offer({ room: m.entrance, mask: 0, steps: 0, revisits: 0, order: order++ });
  while (heap.length) {
    const current = take();
    if (best.get(current.room)!.get(current.mask) !== current) continue;
    // Only a settled return to the entrance proves both costs optimal.
    if (current.mask === full && current.room === m.entrance) {
      const route: number[] = [];
      for (let s: State | undefined = current; s; s = s.previous) route.push(s.room);
      return { steps: current.steps, revisits: current.revisits, route: route.reverse() };
    }
    for (const room of m.graph.get(current.room)!) {
      if (order >= limit || (budget && budget.moves-- <= 0)) return 'Search incomplete. Movement limit reached. Optimum unavailable.';
      const bit = bits.get(room) ?? 0;
      const revisit = (current.mask & bit) !== 0;
      offer({ room, previous: current, order: order++, mask: current.mask | bit,
        steps: current.steps + 1, revisits: current.revisits + Number(revisit) });
    }
  }
  return 'Impossible. No complete return route.';
}

// Measure the selected shortest tour without searching for a different route.
export function shortestCirculation(m: Museum, budget?: { moves: number }) {
  const chosen = tour(m, 'steps', 200000, budget);
  if (typeof chosen === 'string') return chosen;

  // Each physical edge has one ID for both directions, including common spaces.
  const counts = new Map<number, number>();
  for (let i = 1; i < chosen.route.length; i++) {
    const a = chosen.route[i-1], b = chosen.route[i];
    const edge = m.edges.find(e => (e.source === a && e.target === b) || (e.source === b && e.target === a))!;
    counts.set(edge.id, (counts.get(edge.id) ?? 0) + 1);
  }

  // Deduct the first traversal of each distinct edge.
  return { ...chosen, counts, repeats: chosen.steps - counts.size };
}
