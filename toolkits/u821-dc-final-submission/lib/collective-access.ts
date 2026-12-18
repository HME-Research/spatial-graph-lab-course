import type { SpatialNode } from '@student-api';

// door: where the door sits along the shared wall (0 = one end, 1 = the other, 0.5 = middle).
export type CollectiveLink = { source: number; target: number; id: number; door?: number;
  custom?: { readonly [key: string]: unknown } };
export const doorPositionOf = (edge: CollectiveLink) => {
  const value = edge.door ?? edge.custom?.doorPosition;
  return typeof value === 'number' && value >= 0 && value <= 1 ? value : 0.5;
};

// A link whose Door status is "closed" stays in the design but no route may use it.
export function isOpenLink(edge: { readonly custom?: { readonly [key: string]: unknown } }) {
  return edge.custom?.doorStatus !== 'closed';
}

type Box = Pick<SpatialNode, 'position' | 'size'>;
type Point = [number, number, number];
export type DistanceMetric = 'centre' | 'door';

// The door between two linked rooms sits on their shared wall, at `position` along it
// (0 = one end, 1 = the other end, kept 0.5 m clear of the corners; 0.5 = middle).
// The plan drawing does not use this value. Coordinates are in metres (3 m cells).
export function doorPoint(a: Box, b: Box, position = 0.5): Point {
  const span = [0, 1, 2].map(axis => [Math.max(a.position[axis]!, b.position[axis]!) * 3,
    Math.min(a.position[axis]! + a.size[axis]!, b.position[axis]! + b.size[axis]!) * 3] as const);
  // Along a wall, one horizontal axis has zero overlap (the wall line) and the other runs along the wall.
  const along = span[0]![1] - span[0]![0] > 0 && span[1]![1] - span[1]![0] === 0 ? 0
    : span[1]![1] - span[1]![0] > 0 && span[0]![1] - span[0]![0] === 0 ? 1 : -1;
  return span.map(([lo, hi], axis) => {
    if (axis !== along || hi - lo <= 1) return (lo + hi) / 2;
    return lo + 0.5 + position * (hi - lo - 1);
  }) as Point;
}
const between = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

// Shared accessibility rules for both analysis and optimisation.
// metric 'centre': each link counts as the straight line between the two room centres.
// metric 'door':   the walk starts at the bedroom door and ends at the destination's door; inside each room
//                  it is the straight line from the door you enter by to the door you leave by.
export function collectiveAccess(nodes: readonly SpatialNode[], edges: readonly CollectiveLink[], limit: number,
  destinationFunction = 'living-room', metric: DistanceMetric = 'centre') {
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
  const doorAt = new Map<number, number>(edges.map(edge => [edge.id, doorPositionOf(edge)]));
  for (const edge of edges) {
    neighbours.get(edge.source)?.push({ node: edge.target, edge: edge.id });
    neighbours.get(edge.target)?.push({ node: edge.source, edge: edge.id });
  }
  // Walk outwards from all collective living rooms without entering a private room.
  const queue = living.map(room => room.id);
  const depth = new Map(queue.map(id => [id, 0]));
  const metres = new Map(queue.map(id => [id, 0]));
  const nextRoom = new Map<number, { node: number; edge: number }>();
  // exit[r]: the door r is left by on the way to the destination (null for the destination itself).
  const exit = new Map<number, Point | null>(queue.map(id => [id, null]));
  // The walk from `room` to the destination when `room` is left through its link with `via`.
  const walkFrom = (room: number, via: number, edge: number) => {
    if (metric === 'centre') return metres.get(via)! + length(room, via);
    const door = doorPoint(byId.get(room)!, byId.get(via)!, doorAt.get(edge));
    const out = exit.get(via);
    return out ? between(door, out) + metres.get(via)! : 0;
  };
  for (const current of queue) {
    for (const next of neighbours.get(current) ?? []) {
      if (!shared.has(next.node)) continue;
      const steps = depth.get(current)! + 1;
      const distance = walkFrom(next.node, current, next.edge);
      const known = depth.get(next.node);
      // BFS gives minimum steps; among paths of equal depth retain the shortest metric route.
      if (known !== undefined && (known < steps || (known === steps && metres.get(next.node)! <= distance))) continue;
      depth.set(next.node, steps);
      metres.set(next.node, distance);
      exit.set(next.node, doorPoint(byId.get(next.node)!, byId.get(current)!, doorAt.get(next.edge)));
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
    const distanceVia = (next: { node: number; edge: number }) => walkFrom(room.id, next.node, next.edge);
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
