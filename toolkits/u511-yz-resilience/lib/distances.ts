// Access and Open both allow travel in either direction.
type Network = {
  nodes: readonly { id: number }[];
  edges: readonly { source: number; target: number }[];
};

export function connections(graph: Network) {
  const links = new Map<number, number[]>();
  for (const node of graph.nodes) links.set(node.id, []);
  for (const { source, target } of graph.edges) {
    links.get(source)?.push(target);
    links.get(target)?.push(source);
  }
  return links;
}

// Visit nodes in layers so the first visit gives the shortest distance.
export function distances(links: Map<number, number[]>, start: number) {
  const steps = new Map<number, number>();
  if (!links.has(start)) return steps;
  const queue = [start];
  steps.set(start, 0);
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    for (const next of links.get(here) ?? []) {
      if (steps.has(next)) continue;
      steps.set(next, steps.get(here)! + 1);
      queue.push(next);
    }
  }
  return steps;
}
