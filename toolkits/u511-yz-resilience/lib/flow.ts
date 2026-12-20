// Each link stores how many people can still use it.
type Link = { to: number; remaining: number; reverse: number };

export function flowNetwork() {
  const links = new Map<number, Link[]>();

  // Reverse links allow an earlier assignment to move to another shelter.
  function connect(from: number, to: number, capacity: number) {
    const forward = links.get(from) ?? [];
    const back = links.get(to) ?? [];
    const link = { to, remaining: capacity, reverse: back.length };
    back.push({ to: from, remaining: 0, reverse: forward.length });
    forward.push(link);
    links.set(from, forward);
    links.set(to, back);
    return link;
  }

  // Find a shortest path with spare capacity (Edmonds–Karp).
  function augment(source: number, sink: number) {
    const queue = [source];
    const seen = new Set(queue);
    const path = new Map<number, Link>();
    for (let i = 0; i < queue.length && !seen.has(sink); i++) {
      for (const link of links.get(queue[i]!) ?? []) {
        if (link.remaining <= 0 || seen.has(link.to)) continue;
        seen.add(link.to);
        path.set(link.to, link);
        queue.push(link.to);
      }
    }
    if (!seen.has(sink)) return 0;

    // Move as many people as the narrowest link permits.
    const route: Link[] = [];
    let amount = Infinity;
    for (let at = sink; at !== source;) {
      const link = path.get(at)!;
      route.push(link);
      amount = Math.min(amount, link.remaining);
      at = links.get(at)![link.reverse]!.to;
    }
    for (const link of route) {
      link.remaining -= amount;
      links.get(link.to)![link.reverse]!.remaining += amount;
    }
    return amount;
  }

  // Stop when no further assignment can increase coverage.
  function maximum(source: number, sink: number) {
    let total = 0;
    for (let gain = augment(source, sink); gain > 0; gain = augment(source, sink)) total += gain;
    return total;
  }
  return { connect, maximum };
}
