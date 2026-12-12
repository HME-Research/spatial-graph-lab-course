// A room can carry one branch of a path. Each compass direction can supply one endpoint.
type Arc = { from: number; to: number; reverse: Arc; edgeId?: number };
export class Paths {
  private links: Arc[][] = [];
  readonly sink = this.vertex();

  vertex() {
    this.links.push([]);
    return this.links.length - 1;
  }

  // Keep a reverse arc so the second search can reroute the first branch.
  link(from: number, to: number, edgeId?: number) {
    const forward = { from, to, edgeId } as Arc;
    const reverse = { from: to, to: from, reverse: forward } as Arc;
    forward.reverse = reverse;
    this.links[from]!.push(forward);
    return forward;
  }

  // Remove the last temporary proposal from this vertex after testing it.
  unlink(arc: Arc) {
    this.links[arc.from]!.pop();
  }

  // Breadth-first search records the shortest available branch to an exterior endpoint.
  private search(start: number, outgoing: (v: number) => Iterable<Arc>) {
    const queue = [start];
    const parent = new Map<number, Arc>();
    for (let head = 0; head < queue.length; head++) {
      for (const arc of outgoing(queue[head]!)) {
        if (arc.to === start || parent.has(arc.to)) continue;
        parent.set(arc.to, arc);
        if (arc.to === this.sink) {
          const path = [arc];
          while (path[path.length - 1]!.from !== start) path.push(parent.get(path[path.length - 1]!.from)!);
          return path;
        }
        queue.push(arc.to);
      }
    }
    return [];
  }

  // Two independent branches join through the selected room to form one through-path.
  through(start: number): number[] | undefined {
    const first = this.search(start, v => this.links[v]!);
    if (!first.length) return;
    const used = new Set(first);
    const back = new Map(first.map(arc => [arc.to, arc.reverse]));
    const second = this.search(start, v => {
      const available = this.links[v]!.filter(arc => !used.has(arc));
      const reverse = back.get(v);
      if (reverse) available.push(reverse);
      return available;
    });
    if (!second.length) return;
    for (const arc of second) {
      if (!used.delete(arc.reverse)) used.add(arc);
    }

    // Trace the two final branches, keeping only real design edges for the highlight.
    const edges: number[] = [];
    for (let branch = 0; branch < 2; branch++) {
      for (const arc of this.search(start, v => this.links[v]!.filter(link => used.has(link)))) {
        used.delete(arc);
        if (arc.edgeId !== undefined) edges.push(arc.edgeId);
      }
    }
    return edges;
  }
}
