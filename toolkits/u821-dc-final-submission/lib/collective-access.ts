import type { SpatialNode } from '@student-api';

export type CollectiveLink = { source: number; target: number; id: number };

// Shared accessibility rules for both analysis and optimisation.
export function collectiveAccess(nodes: readonly SpatialNode[], edges: readonly CollectiveLink[], limit: number, destinationFunction = 'living-room') {
  const bedrooms = nodes.filter(room => room.function === 'bedroom');
  const shared = new Set(nodes.filter(room => room.function !== 'bedroom' &&
    room.custom.collectiveAccess === true && room.custom.privacy !== 'restricted').map(room => room.id));
  const living = nodes.filter(room => room.function === destinationFunction && shared.has(room.id));
  const byId = new Map(nodes.map(room => [room.id, room]));
  // The lab uses 3 m grid cells on every axis; centre-to-centre length is a travel proxy.
  const length = (a: number, b: number) => {
    const first = byId.get(a)!, second = byId.get(b)!;
    return 3 * Math.hypot(...[0, 1, 2].map(axis =>
      first.position[axis]! + first.size[axis]! / 2 - second.position[axis]! - second.size[axis]! / 2));
  };
  const neighbours = new Map(nodes.map(room => [room.id, [] as { node: number; edge: number }[]]));
  for (const edge of edges) {
    neighbours.get(edge.source)?.push({ node: edge.target, edge: edge.id });
    neighbours.get(edge.target)?.push({ node: edge.source, edge: edge.id });
  }
  // Walk outwards from all collective living rooms without entering a private room.
  const queue = living.map(room => room.id);
  const depth = new Map(queue.map(id => [id, 0]));
  const metres = new Map(queue.map(id => [id, 0]));
  const nextRoom = new Map<number, { node: number; edge: number }>();
  for (const current of queue) {
    for (const next of neighbours.get(current) ?? []) {
      if (!shared.has(next.node)) continue;
      const steps = depth.get(current)! + 1;
      const distance = metres.get(current)! + length(current, next.node);
      const known = depth.get(next.node);
      // BFS gives minimum steps; among paths of equal depth retain the shortest metric route.
      if (known !== undefined && (known < steps || (known === steps && metres.get(next.node)! <= distance))) continue;
      depth.set(next.node, steps);
      metres.set(next.node, distance);
      nextRoom.set(next.node, { node: current, edge: next.edge });
      if (known === undefined) queue.push(next.node);
    }
  }
  const distances: Record<number, number | null> = {};
  const travelMetres: Record<number, number | null> = {};
  const finite: number[] = [];
  const finiteMetres: number[] = [];
  let covered = 0;
  for (const room of bedrooms) {
    const options = (neighbours.get(room.id) ?? []).filter(next => depth.has(next.node));
    const distanceVia = (next: { node: number }) => metres.get(next.node)! + length(room.id, next.node);
    options.sort((a, b) => depth.get(a.node)! - depth.get(b.node)! || distanceVia(a) - distanceVia(b) || a.node - b.node);
    const nearest = options[0];
    distances[room.id] = nearest ? depth.get(nearest.node)! + 1 : null;
    travelMetres[room.id] = nearest ? Math.round(distanceVia(nearest) * 10) / 10 : null;
    if (!nearest) continue;
    const steps = distances[room.id]!;
    finite.push(steps);
    finiteMetres.push(travelMetres[room.id]!);
    if (steps <= limit) covered++;
    nextRoom.set(room.id, nearest);
  }
  const unreachable = bedrooms.length - finite.length;
  const max = finite.length ? Math.max(...finite) : 0;
  const gap = finite.length ? max - Math.min(...finite) : 0;
  const percentage = bedrooms.length ? Math.round(1000 * covered / bedrooms.length) / 10 : 0;
  const distanceGap = finiteMetres.length ? Math.round((Math.max(...finiteMetres) - Math.min(...finiteMetres)) * 10) / 10 : 0;
  const totalMetres = Math.round(finiteMetres.reduce((sum, value) => sum + value, 0) * 10) / 10;
  return { bedrooms, shared, living, distances, nextRoom, covered, unreachable, max, gap, percentage,
    travelMetres, distanceGap, totalMetres, total: finite.reduce((sum, steps) => sum + steps, 0) };
}
