import type { Museum } from './graph';

type Link = { id: number, a: number, b: number };
type Network = {
  repeats: number, steps: number, revisits: number,
  counts: Map<number, number>, visits: Record<number, number>,
};

// Grow a tree in edge ID order. Each edge closing a tree path defines one independent cycle.
function cycleBasis(n: number, links: Link[]) {
  const tree = Array.from({ length: n }, () => [] as { to: number, edge: number }[]);
  const cycles: number[][] = [];
  function path(at: number, goal: number, parent: number): number[] | undefined {
    if (at === goal) return [];
    for (const { to, edge } of tree[at]!) {
      if (to === parent) continue;
      const rest = path(to, goal, at);
      if (rest) return [edge, ...rest];
    }
  }
  for (const [edge, { a, b }] of links.entries()) {
    const existing = path(a, b, -1);
    if (existing) cycles.push([...existing, edge]);
    else {
      tree[a]!.push({ to: b, edge });
      tree[b]!.push({ to: a, edge });
    }
  }
  return cycles;
}

// Each bit represents one of at most 20 rooms. Flood from a room to find its component.
function component(start: number, neighbours: number[]) {
  let reached = 0, pending = 1 << start;
  while (pending) {
    const bit = pending & -pending;
    reached |= bit;
    const room = 31 - Math.clz32(bit);
    pending = (pending | neighbours[room]!) & ~reached;
  }
  return reached;
}

// Compare only the three requested costs. The first exact tie wins.
function improves(best: Network | undefined, repeats: number, steps: number, revisits: number) {
  if (!best || repeats !== best.repeats) return !best || repeats < best.repeats;
  if (steps !== best.steps) return steps < best.steps;
  return revisits < best.revisits;
}

export function circulationNetwork(m: Museum, limit = 1000000) {
  if (m.unreachable.length) return 'Impossible. Unreachable galleries: ' + m.unreachable.join(', ');

  // Ignore isolated optional rooms outside the entrance component. Keep original IDs for display.
  const ids = [...m.baseline.keys()].sort((a,b) => a-b);
  const n = ids.length;
  const entrance = ids.indexOf(m.entrance);
  const galleries = m.galleries.map(id => ids.indexOf(id));
  const required = galleries.reduce((mask,i) => mask | (1 << i), 1 << entrance);
  const links = m.edges.filter(e => m.baseline.has(e.source)).map(e => ({
    id: e.id, a: ids.indexOf(e.source), b: ids.indexOf(e.target),
  }));

  // C = E - V + 1 for this connected graph. Even one check per pattern must fit.
  const rank = links.length - n + 1;
  const incomplete = 'Search incomplete. Limit reached. Minimum unavailable.';
  if (2 ** rank > limit) return incomplete;
  const cycles = cycleBasis(n, links);
  const once = new Uint8Array(links.length);
  const doubled: Link[] = [];
  const degree = Array<number>(n).fill(0);
  const neighbours = Array<number>(n).fill(0);
  let best: Network | undefined;

  // Add or remove one physical connection with the specified traversal multiplicity.
  function change({a,b}: Link, amount: number) {
    degree[a]! += amount;
    degree[b]! += amount;
    neighbours[a]! ^= 1 << b;
    neighbours[b]! ^= 1 << a;
  }

  // A connected, positive even-degree network guarantees a closed tour.
  function evaluate(selected: number, singles: number) {
    if ((selected & required) !== required || component(entrance, neighbours) !== selected) return;
    for (let i = 0; i < n; i++) {
      if ((selected & (1 << i)) && (!degree[i] || degree[i]! % 2)) return;
    }
    const repeats = doubled.length;
    const steps = singles + 2 * repeats;
    const revisits = galleries.reduce((sum,i) => sum + degree[i]! / 2 - 1, 0);
    if (!improves(best, repeats, steps, revisits)) return;

    // Copy only the winning traversal counts and gallery visits.
    const counts = new Map<number, number>();
    for (const [i,edge] of links.entries()) if (once[i]) counts.set(edge.id, 1);
    for (const edge of doubled) counts.set(edge.id, 2);
    const visits: Record<number, number> = {};
    for (const i of galleries) visits[ids[i]!] = degree[i]! / 2;
    best = { repeats, steps, revisits, counts, visits };
  }

  // Enumerate combinations explicitly in ascending edge order, then undo each choice.
  function choose(pool: Link[], first: number, left: number, selected: number, singles: number): boolean {
    if (--limit < 0) return false;
    if (!left) {
      evaluate(selected, singles);
      return true;
    }
    for (let i = first; i <= pool.length - left; i++) {
      const edge = pool[i]!;
      doubled.push(edge);
      change(edge, 2);
      const complete = choose(pool, i+1, left-1, selected, singles);
      change(edge, -2);
      doubled.pop();
      if (!complete) return false;
    }
    return true;
  }

  // Count the single-use components, including each isolated required room.
  function completePattern() {
    if (--limit < 0) return false;
    let fixed = required, singles = 0;
    for (const [i,edge] of links.entries()) {
      if (!once[i]) continue;
      change(edge, 1);
      fixed |= (1 << edge.a) | (1 << edge.b);
      singles++;
    }
    let components = 0, unseen = fixed;
    while (unseen) {
      unseen &= ~component(31 - Math.clz32(unseen), neighbours);
      components++;
    }

    // Each extra optional room starts isolated, adding one to K and to K - 1.
    const optional = ((1 << n) - 1) ^ fixed;
    for (let extra = 0; ; extra = (extra - optional) & optional) {
      if (--limit < 0) return false;
      const selected = fixed | extra;
      let needed = components - 1;
      for (let bits = extra; bits; bits &= bits - 1) needed++;
      const steps = singles + 2 * needed;

      // Skip only strictly worse scores. Tied step counts can still improve revisits.
      if (!best || needed < best.repeats || (needed === best.repeats && steps <= best.steps)) {
        if (!needed) evaluate(selected, singles);
        else {
          const pool = links.filter((e,i) => !once[i] && (selected & (1 << e.a)) && (selected & (1 << e.b)));
          if (!choose(pool, 0, needed, selected, singles)) return false;
        }
      }
      if (extra === optional) break;
    }
    degree.fill(0);
    neighbours.fill(0);
    return true;
  }

  // Include each basis cycle first, then exclude it. XOR cancels shared edges.
  function enumerate(i: number): boolean {
    if (i === cycles.length) return completePattern();
    for (const edge of cycles[i]!) once[edge]! ^= 1;
    if (!enumerate(i+1)) return false;
    for (const edge of cycles[i]!) once[edge]! ^= 1;
    return enumerate(i+1);
  }
  if (!enumerate(0)) return incomplete;
  return best ?? 'No valid closed circulation network.';
}
