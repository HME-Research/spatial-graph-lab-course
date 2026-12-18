import type { SpatialAlgorithmContext } from '@student-api';

import { publicRoom } from './graph';

type Box = { x: number, y: number, right: number, top: number };
export type Placement = Box & { neighbours: number[] };

// Positive overlap is occupied space. Zero overlap on just one axis is a shared wall.
function contact(a: Box, b: Box) {
  const dx = Math.min(a.right, b.right) - Math.max(a.x, b.x);
  const dy = Math.min(a.top, b.top) - Math.max(a.y, b.y);
  if (dx > 0 && dy > 0) return 'overlap';
  if ((dx === 0 && dy > 0) || (dy === 0 && dx > 0)) return 'wall';
  return 'none';
}

// Protect the full band of possible straight lanes, even for non-walkable routes.
function corridor(a: Box, b: Box): Box | undefined {
  const x = Math.max(a.x, b.x), right = Math.min(a.right, b.right);
  const y = Math.max(a.y, b.y), top = Math.min(a.top, b.top);
  if (x > right && y < top) return { x: right, right: x, y, top };
  if (y > top && x < right) return { x, right, y: top, top: y };
}

export function placements(ctx: SpatialAlgorithmContext, statuses: Map<number, unknown>,
                           width: number, depth: number, rotate: boolean) {
  // Include every room occupying level zero, even when its base is lower.
  const floors = ctx.design.nodes.filter(n => n.position[2] <= 0 && n.position[2] + n.size[2] > 0);
  const rooms = floors.map(n => ({
    id: n.id, x: n.position[0], y: n.position[1],
    right: n.position[0] + n.size[0], top: n.position[1] + n.size[1],
    eligible: publicRoom(n, ctx.nodeCustom(n.id)),
  })).sort((a,b) => a.id - b.id);

  // A straight route can occupy level zero only if both rooms span it.
  const reserved: Box[] = [];
  for (const edge of ctx.design.edges) {
    const status = statuses.get(edge.id);
    if (status === 'direct' || status === 'unresolved') continue;
    if (status !== 'routed') return 'Cannot verify corridor clearance.';
    const a = rooms.find(r => r.id === edge.source);
    const b = rooms.find(r => r.id === edge.target);
    if (!a || !b) continue;
    const band = corridor(a,b);
    if (!band) return 'Cannot locate a safe corridor reservation for edge ' + edge.id + '.';
    reserved.push(band);
  }

  // Test each rectangle only once, within the application's coordinate bounds.
  const seen = new Set<string>();
  const results: Placement[] = [];
  function test(x: number, y: number, w: number, d: number) {
    const key = [x,y,w,d].join(',');
    if (seen.has(key)) return;
    seen.add(key);
    const box = { x, y, right: x + w, top: y + d };
    if (x < -1000 || y < -1000 || box.right > 1001 || box.top > 1001) return;
    if (reserved.some(r => contact(box,r) === 'overlap')) return;
    const neighbours = [];
    for (const room of rooms) {
      const hit = contact(box,room);
      if (hit === 'overlap') return;
      if (hit === 'wall' && room.eligible) neighbours.push(room.id);
    }
    if (neighbours.length) results.push({ ...box, neighbours });
  }

  // Slide along all four sides, including partial shared walls and courtyard gaps.
  function scan(w: number, d: number) {
    for (const r of rooms) {
      if (!r.eligible) continue;
      for (let x = r.x - w + 1; x < r.right; x++) {
        test(x, r.y - d, w, d);
        test(x, r.top, w, d);
      }
      for (let y = r.y - d + 1; y < r.top; y++) {
        test(r.x - w, y, w, d);
        test(r.right, y, w, d);
      }
    }
  }
  scan(width, depth);
  if (rotate && width !== depth) scan(depth, width);
  return results.sort((a,b) => a.x - b.x || a.y - b.y || a.right - b.right);
}

// Yield every non-empty door subset up to the selected maximum.
export function* doorSets(ids: number[], maximum: number, first = 0, chosen: number[] = []): Generator<number[]> {
  for (let i = first; i < ids.length; i++) {
    const next = [...chosen, ids[i]!];
    yield next;
    if (next.length < maximum) yield* doorSets(ids, maximum, i+1, next);
  }
}
