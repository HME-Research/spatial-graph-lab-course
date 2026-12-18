import { defineSpatialAlgorithm, type SpatialNode, type SpatialOperation } from '@student-api';
import { collectiveAccess, doorPositionOf, isOpenLink, type CollectiveLink, type DistanceMetric } from '../lib/collective-access';
import { seededRandom } from '../lib/random';

type Pair = [number, number];
type Box = Pick<SpatialNode, 'position' | 'size'>;
type Access = ReturnType<typeof collectiveAccess>;

// ---- geometry helpers (3 m grid cells) -------------------------------------------------
function overlap(a: Box, b: Box, axis: number) {
  return Math.min(a.position[axis]! + a.size[axis]!, b.position[axis]! + b.size[axis]!) -
    Math.max(a.position[axis]!, b.position[axis]!);
}
// Two rooms touch when they share a face of positive area.
function touches(a: Box, b: Box) {
  const lengths = [0, 1, 2].map(axis => overlap(a, b, axis));
  return lengths.filter(length => length === 0).length === 1 && lengths.every(length => length >= 0);
}
function overlaps(a: Box, b: Box) {
  return [0, 1, 2].every(axis => overlap(a, b, axis) > 0);
}
// A door needs a shared wall (not a floor or ceiling).
function wall(a: Box, b: Box) {
  return touches(a, b) && overlap(a, b, 2) > 0;
}
const pairKey = (a: number, b: number) => a < b ? `${a}:${b}` : `${b}:${a}`;
// A room is on floor f when one of its cells is at that level (a stair is on every floor it spans).
const onFloor = (room: Box, floor: number) => room.position[2] <= floor && floor < room.position[2] + room.size[2];

// Positions beside an anchor room, keeping the room's own size and floor.
function besidePositions(room: SpatialNode, anchor: SpatialNode): SpatialNode['position'][] {
  const [x, y, z] = anchor.position;
  const [aw, ah, az] = anchor.size;
  const [w, h, height] = room.size;
  const floor = room.position[2];
  const positions: SpatialNode['position'][] = [];
  if (floor < z + az && floor + height > z) {
    for (let offset = 1 - h; offset < ah; offset++) positions.push([x - w, y + offset, floor], [x + aw, y + offset, floor]);
    for (let offset = 1 - w; offset < aw; offset++) positions.push([x + offset, y - h, floor], [x + offset, y + ah, floor]);
  }
  return positions;
}
// The main entrance must still be reachable from outside on at least one side.
function exteriorEntrance(nodes: readonly SpatialNode[]) {
  return nodes.filter(room => room.function === 'main-entrance').every(room =>
    [0, 1].some(axis => {
      const transverse = 1 - axis;
      return [-1, 1].some(direction => nodes.every(other => {
        if (other.id === room.id || overlap(room, other, 2) <= 0 || overlap(room, other, transverse) <= 0) return true;
        return direction > 0
          ? other.position[axis]! + other.size[axis]! <= room.position[axis]! + room.size[axis]!
          : other.position[axis]! >= room.position[axis]!;
      }));
    }));
}
// Outer wall length of one floor (metres): every cell edge on that floor with no room beside it.
// A shorter outer wall means a more compact plan with fewer wings and tails.
function floorWall(nodes: readonly Box[], floor: number) {
  const cells = new Set<string>();
  for (const room of nodes) if (onFloor(room, floor))
    for (let x = 0; x < room.size[0]; x++) for (let y = 0; y < room.size[1]; y++) cells.add(`${room.position[0] + x},${room.position[1] + y}`);
  let edges = 0;
  for (const cell of cells) {
    const [x, y] = cell.split(',').map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(`${x! + dx!},${y! + dy!}`)) edges++;
  }
  return 3 * edges;
}
// Window rule: a room has an outside wall when one of its cell edges on its floor has no room beside it.
function hasOutsideWall(room: Box, nodes: readonly Box[], floor: number) {
  const cells = new Set<string>();
  for (const other of nodes) if (onFloor(other, floor))
    for (let x = 0; x < other.size[0]; x++) for (let y = 0; y < other.size[1]; y++) cells.add(`${other.position[0] + x},${other.position[1] + y}`);
  for (let x = 0; x < room.size[0]; x++) for (let y = 0; y < room.size[1]; y++) {
    const cx = room.position[0] + x, cy = room.position[1] + y;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(`${cx + dx!},${cy + dy!}`)) return true;
  }
  return false;
}
// Upper-floor cells with no room underneath.
function unsupportedCells(nodes: readonly Box[]) {
  let count = 0;
  for (const room of nodes) {
    const [x, y, z] = room.position;
    if (z <= 0) continue;
    for (let dx = 0; dx < room.size[0]; dx++) for (let dy = 0; dy < room.size[1]; dy++) {
      if (!nodes.some(below => below.position[2] < z && below.position[2] + below.size[2] >= z &&
        x + dx >= below.position[0] && x + dx < below.position[0] + below.size[0] &&
        y + dy >= below.position[1] && y + dy < below.position[1] + below.size[1])) count++;
    }
  }
  return count;
}

// X2 in short:
//  1. Door rules: a bedroom opens only onto the hallway of its own floor; the one stair node links only to hallways.
//     Links that break a rule are closed (Door status), and missing hallway doors are added.
//  2. Search: grow many Level 0 layouts, then build the upper floors on the best ones (rooms keep size and floor).
//     Every plan must keep each bedroom on an outside wall and must not get a longer outer wall than the original.
//  3. Score each floor on its own: Level 0 bedrooms walk to the living room, upper bedrooms walk to the stair.
//     The stair counts as one step, like a hallway.
//  4. Refine the best plans: move, turn or swap rooms one cell at a time, and (door to door) slide doors along walls.
export default defineSpatialAlgorithm({
  id: 'floor-circulation-x2',
  label: 'Collective Circulation Optimisation X2',
  parameters: {
    distance: { kind: 'enum', values: ['door', 'centre'], default: 'door', label: 'Distance (door to door / centre to centre)' },
    mode: { kind: 'enum', values: ['equal', 'balanced', 'compact'], default: 'equal', label: 'Mode (equal / balanced / compact)' },
    tolerance: { kind: 'number', label: 'Equal within (m)', min: 0, max: 5, default: 0.5 },
    limit: { kind: 'number', label: 'Maximum steps on each floor', min: 1, max: 10, default: 2 },
    seed: { kind: 'number', label: 'Search seed', min: 0, max: 4294967295, default: 1 },
    attempts: { kind: 'number', label: 'Layout search attempts per floor', min: 1, max: 2000, default: 1000 },
  },
  run(ctx) {
    const noChange = (summary: string) => ({ kind: 'transformation' as const, summary, operations: [] });
    const limit = ctx.params.limit ?? 2;
    if (!Number.isInteger(limit)) return noChange('Use a whole-number step limit.');
    const nodes = ctx.design.nodes.map(room => ({ ...room, custom: ctx.nodeCustom(room.id) }));
    const byId = new Map(nodes.map(room => [room.id, room]));
    const allEdges = ctx.design.edges;
    if (allEdges.some(edge => !ctx.touches(edge.source, edge.target) || ctx.metrics.value('resolution-status', edge.id) === 'unresolved'))
      return noChange('Correct indirect or unresolved links first.');
    const openEdges = allEdges.filter(isOpenLink);
    const shared = collectiveAccess(nodes, openEdges, limit).shared;

    // ---- roles, found by Function ----------------------------------------------------------
    const top = Math.max(...nodes.map(room => room.position[2] + room.size[2])) - 1;
    const floors = Array.from({ length: top + 1 }, (_, floor) => floor);
    const hallOf = new Map<number, SpatialNode>();
    for (const floor of floors) {
      const hall = nodes.find(room => room.function === 'hallway' && room.size[2] === 1 && room.position[2] === floor && shared.has(room.id));
      if (hall) hallOf.set(floor, hall);
    }
    const living = nodes.filter(room => room.function === 'living-room' && room.position[2] === 0 && shared.has(room.id));
    const bedrooms = nodes.filter(room => room.function === 'bedroom');
    const stair = floors.length > 1 ? nodes.find(room => room.function === 'staircase' && floors.every(floor => onFloor(room, floor))) : undefined;
    if (!living.length) return noChange('A living room with Collective access is needed on Level 0.');
    if (floors.length > 1 && !stair) return noChange('Use one staircase node that spans every floor (size z = number of floors).');
    for (const room of bedrooms) if (!hallOf.has(room.position[2])) return noChange(`Bedroom #${room.id} needs a collective hallway on its floor.`);
    for (const floor of floors) if (!hallOf.has(floor) && floor > 0) return noChange(`Level ${floor} needs a collective hallway.`);
    if (!hallOf.has(0)) return noChange('Level 0 needs a collective hallway.');

    // ---- door rules ------------------------------------------------------------------------
    // 1. A bedroom opens only onto the hallway of its own floor. 2. The stair links only to hallways.
    // The API cannot delete links, so a link that breaks a rule is closed (Door status = closed).
    const isHall = (id: number) => [...hallOf.values()].some(hall => hall.id === id);
    const breaks = (edge: { source: number; target: number; relationship: string }) => {
      for (const [a, b] of [[edge.source, edge.target], [edge.target, edge.source]] as const) {
        const room = byId.get(a)!;
        if (room.function === 'bedroom' && (b !== hallOf.get(room.position[2])!.id || edge.relationship !== 'access')) return true;
        if (stair && a === stair.id && !isHall(b)) return true;
      }
      return false;
    };
    const closing = openEdges.filter(breaks);
    const closingIds = new Set(closing.map(edge => edge.id));
    const kept = openEdges.filter(edge => !closingIds.has(edge.id));
    const closed = allEdges.filter(edge => !isOpenLink(edge) || closingIds.has(edge.id));

    // Doors every plan must have: bedrooms and shared service rooms to their floor's hallway,
    // the ground hallway to the living room, and the stair to the hallway of every floor.
    const existing = new Set(allEdges.map(edge => pairKey(edge.source, edge.target)));
    const additions: Pair[] = [];
    const need = (a: number, b: number) => { if (!existing.has(pairKey(a, b))) { additions.push([a, b]); existing.add(pairKey(a, b)); } };
    for (const room of bedrooms) need(room.id, hallOf.get(room.position[2])!.id);
    for (const room of nodes.filter(r => ['bathroom', 'laundry-room', 'utility-room', 'storage-room'].includes(r.function) && shared.has(r.id) && r.size[2] === 1))
      if (hallOf.has(room.position[2])) need(room.id, hallOf.get(room.position[2])!.id);
    if (!living.some(room => existing.has(pairKey(room.id, hallOf.get(0)!.id)))) need(hallOf.get(0)!.id, living[0]!.id);
    if (stair) for (const floor of floors) need(stair.id, hallOf.get(floor)!.id);
    const links: CollectiveLink[] = [...kept, ...additions.map(([source, target], i) => ({ source, target, id: -i - 1 }))];
    const required: Pair[] = links.map(edge => [edge.source, edge.target]);
    const together: Pair[] = [...required, ...closed.map(edge => [edge.source, edge.target] as Pair)];

    // Every room must still be reachable from the entrance through open links.
    const entrance = nodes.find(room => room.function === 'main-entrance');
    if (!entrance) return noChange('A main entrance is required.');
    const reach = new Set([entrance.id]);
    for (const id of reach) for (const [a, b] of required) { if (a === id) reach.add(b); if (b === id) reach.add(a); }
    if (reach.size !== nodes.length) return noChange('The required doors would leave part of the design disconnected.');

    // ---- scoring one floor --------------------------------------------------------------------
    // Level 0: every bedroom walks to the living room. Upper floors: every bedroom walks to the stair.
    // Only the rooms and links of that floor count; the stair counts as a circulation room like a hallway.
    // Door positions along each wall, keyed by room pair (0.5 = middle). Only the door-to-door distance uses them.
    const startDoors = new Map<string, number>();
    for (const edge of kept) startDoors.set(pairKey(edge.source, edge.target), doorPositionOf(edge));
    function floorScore(plan: readonly SpatialNode[], floor: number, doors = startDoors): Access | undefined {
      const rooms = plan.filter(room => onFloor(room, floor)).map(room =>
        room.size[2] > 1 ? { ...room, position: [room.position[0], room.position[1], floor] as SpatialNode['position'], size: [room.size[0], room.size[1], 1] as SpatialNode['size'] } : room);
      const ids = new Set(rooms.map(room => room.id));
      const floorLinks = links.filter(edge => ids.has(edge.source) && ids.has(edge.target))
        .map(edge => ({ source: edge.source, target: edge.target, id: edge.id, door: doors.get(pairKey(edge.source, edge.target)) ?? 0.5 }));
      const result = collectiveAccess(rooms, floorLinks, limit, floor === 0 ? 'living-room' : 'staircase', metric);
      if (!result.bedrooms.length) return result;
      if (!result.living.length || result.unreachable) return undefined;
      // Every bedroom must reach its destination through the hallway first.
      const hall = hallOf.get(floor)!.id;
      if (!result.bedrooms.every(room => result.nextRoom.get(room.id)?.node === hall)) return undefined;
      return result;
    }
    // Distances are compared to 0.1 m, as reported, so that the tie-breaks below can act.
    const tenth = (value: number) => Math.round(value * 10) / 10;
    // Three modes rank the same valid plans in a different order. All keep every rule; the designer picks one.
    //   equal:    most equal walks first, then the shorter outer wall.
    //   balanced: walks within 1.0 m of each other count as equal, then the shorter outer wall.
    //   compact:  shortest outer wall first, then the most equal walks.
    const mode = ctx.params.mode ?? 'equal';
    const metric = (ctx.params.distance ?? 'door') as DistanceMetric;
    //   In every mode, walks that differ by no more than "Equal within" count as equal.
    const tolerance = Math.max(0, ctx.params.tolerance ?? 0.5);
    const floorKey = (r: Access, wall: number) => {
      const steps = [-r.covered, r.gap];
      const gap = tenth(r.distanceGap), rest = [r.total, tenth(r.totalMetres)];
      // spread: how far the walks are, in total, from their average. Unlike the gap (longest minus shortest),
      // it also falls when only one of two equally long walks gets shorter, which lets the search keep improving.
      const walks = r.bedrooms.map(room => r.travelMetres[room.id] ?? 0);
      const mean = walks.reduce((sum, value) => sum + value, 0) / Math.max(1, walks.length);
      const spread = tenth(walks.reduce((sum, value) => sum + Math.abs(value - mean), 0));
      const equal = gap <= tolerance + 1e-9 ? 0 : spread;
      if (mode === 'compact') return [...steps, wall, equal, gap, ...rest];
      if (mode === 'balanced') return [...steps, gap <= Math.max(1, tolerance) ? 0 : spread, wall, gap, ...rest];
      return [...steps, equal, gap, ...rest, wall];
    };
    // Compactness rule: no floor may end up with a longer outer wall than in the original design.
    const originalWall = floors.map(floor => floorWall(nodes, floor));
    // Every bedroom on the floor needs an outside wall for a window.
    const bedroomsLit = (plan: readonly SpatialNode[], floor: number) => plan.every(room =>
      room.function !== 'bedroom' || room.position[2] !== floor || hasOutsideWall(room, plan, floor));
    const centre = (room: Box, axis: number) => room.position[axis]! + room.size[axis]! / 2;
    const stairToLiving = (plan: readonly SpatialNode[]) => {
      if (!stair) return 0;
      const s = plan.find(room => room.id === stair.id)!, l = plan.find(room => room.id === living[0]!.id)!;
      return tenth(3 * Math.hypot(centre(s, 0) - centre(l, 0), centre(s, 1) - centre(l, 1)));
    };
    const better = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! < b[i]!; return false; };

    // ---- growing a layout ------------------------------------------------------------------
    const random = seededRandom(ctx.params.seed ?? 1);
    const pick = (count: number) => Math.floor(random() * count);
    const attempts = ctx.params.attempts ?? 1000;
    const originalUnsupported = unsupportedCells(nodes);
    // Place `movable` rooms one by one against rooms already placed that they must touch.
    function grow(fixed: readonly SpatialNode[], movable: readonly SpatialNode[], start?: SpatialNode) {
      const placed = new Map<number, SpatialNode>(fixed.map(room => [room.id, room]));
      if (start) placed.set(start.id, start);
      const remaining = movable.filter(room => !placed.has(room.id));
      while (remaining.length) {
        const options = remaining.map(room => ({ room, anchors: together.flatMap(([a, b]) =>
          a === room.id && placed.has(b) ? [placed.get(b)!] : b === room.id && placed.has(a) ? [placed.get(a)!] : [])
          .filter(anchor => overlap(anchor, room, 2) > 0 || anchor.size[2] > 1) }));
        const mostAnchors = Math.max(...options.map(option => option.anchors.length));
        if (!mostAnchors) return undefined;
        const eligible = options.filter(option => option.anchors.length === mostAnchors);
        const { room, anchors } = eligible[pick(eligible.length)]!;
        const [w, h, z] = room.size;
        const sized = pick(2) ? { ...room, size: [h, w, z] as SpatialNode['size'] } : room;
        const free = besidePositions(sized, anchors[0]!).map(position => ({ ...sized, position })).filter(candidate =>
          anchors.every(anchor => touches(candidate, anchor)) && [...placed.values()].every(other => !overlaps(candidate, other)));
        if (!free.length) return undefined;
        // Compact growth: most of the time, place the room where it shares the most wall with rooms already placed.
        const contact = (candidate: SpatialNode) => [...placed.values()].reduce((sum, other) =>
          sum + (touches(candidate, other) && overlap(candidate, other, 2) > 0 ? Math.max(overlap(candidate, other, 0), overlap(candidate, other, 1)) : 0), 0);
        const most = Math.max(...free.map(contact));
        const snug = free.filter(candidate => contact(candidate) === most);
        const choices = random() < 0.75 ? snug : free;
        placed.set(room.id, choices[pick(choices.length)]!);
        remaining.splice(remaining.findIndex(other => other.id === room.id), 1);
      }
      return placed;
    }
    // A layout is valid when every required door has a shared wall and closed links still touch.
    const doorsOk = (plan: Map<number, SpatialNode>, pairs: readonly Pair[]) => pairs.every(([a, b]) =>
      !plan.has(a) || !plan.has(b) || (required.some(([x, y]) => pairKey(x, y) === pairKey(a, b)) ? wall(plan.get(a)!, plan.get(b)!) : touches(plan.get(a)!, plan.get(b)!)));

    // Phase 1, Level 0: the ground-floor rooms and the stair.
    const groundRooms = nodes.filter(room => room.position[2] === 0);
    const upperRooms = nodes.filter(room => room.position[2] > 0);
    type Ground = { rooms: SpatialNode[]; score: Access; moved: boolean };
    const grounds: Ground[] = [];
    const tryGround = (placed: Map<number, SpatialNode> | undefined, moved: boolean) => {
      if (!placed) return;
      const rooms = groundRooms.map(room => placed.get(room.id)!);
      if (!exteriorEntrance(rooms) || !doorsOk(placed, together) || floorWall(rooms, 0) > originalWall[0]! || !bedroomsLit(rooms, 0)) return;
      const score = floorScore(rooms, 0);
      if (score) grounds.push({ rooms, score, moved });
    };
    tryGround(new Map(groundRooms.map(room => [room.id, room])), false);
    const hall0 = hallOf.get(0)!;
    for (let attempt = 0; attempt < attempts; attempt++) tryGround(grow([], groundRooms, hall0), true);
    if (!grounds.length) return noChange('No ground-floor layout meets the door rules.');
    const groundKey = (g: Ground) => [...floorKey(g.score, floorWall(g.rooms, 0)), stairToLiving(g.rooms)];
    grounds.sort((a, b) => better(groundKey(a), groundKey(b)) ? -1 : better(groundKey(b), groundKey(a)) ? 1 : Number(a.moved) - Number(b.moved));
    // Keep the best distinct ground floors to build the upper floors on.
    const seen = new Set<string>();
    const shortlist = grounds.filter(g => { const k = JSON.stringify(g.rooms.map(r => [r.position, r.size])); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, upperRooms.length ? 12 : 1);

    // Phase 2, upper floors: grow from the stair, keeping the ground floor fixed.
    type Plan = { rooms: SpatialNode[]; ground: Access; upper: Access[]; moved: boolean };
    let best: Plan | undefined;
    const upperAttempts = attempts;
    // Order: Level 0 first, then each upper floor (each ranked by the mode), then the stair nearer the living room.
    const planKey = (p: Plan) => [...floorKey(p.ground, floorWall(p.rooms, 0)),
      ...p.upper.flatMap((score, i) => floorKey(score, floorWall(p.rooms, i + 1))), stairToLiving(p.rooms)];
    const candidates: Plan[] = [];
    for (const ground of shortlist) {
      const tryPlan = (placed: Map<number, SpatialNode> | undefined, moved: boolean) => {
        if (!placed) return;
        const rooms = nodes.map(room => placed.get(room.id)!);
        if (unsupportedCells(rooms) > originalUnsupported || !doorsOk(placed, together)) return;
        if (rooms.some((a, i) => rooms.slice(i + 1).some(b => overlaps(a, b)))) return;
        if (floors.some(floor => floor > 0 && (floorWall(rooms, floor) > originalWall[floor]! || !bedroomsLit(rooms, floor)))) return;
        const upper = floors.slice(1).map(floor => floorScore(rooms, floor));
        if (upper.some(score => !score)) return;
        const plan: Plan = { rooms, ground: ground.score, upper: upper as Access[], moved: moved || ground.moved };
        candidates.push(plan);
        if (!best || better(planKey(plan), planKey(best)) || (!better(planKey(best), planKey(plan)) && !plan.moved && best.moved)) best = plan;
      };
      if (!upperRooms.length) { tryPlan(new Map(ground.rooms.map(room => [room.id, room])), false); continue; }
      tryPlan(new Map([...ground.rooms, ...upperRooms].map(room => [room.id, room])), false);
      for (let attempt = 0; attempt < upperAttempts; attempt++) tryPlan(grow(ground.rooms, upperRooms), true);
    }
    const found = best as Plan | undefined;
    if (!found) return noChange('No upper-floor layout fits above the best ground floors.');
    const searched: Plan = found;

    // ---- refinement ------------------------------------------------------------------------
    // Check every rule for a whole plan and score it (Level 0 first, then each upper floor, then the stair).
    const evaluate = (rooms: SpatialNode[], doors: Map<string, number>) => {
      if (rooms.some((a, i) => rooms.slice(i + 1).some(b => overlaps(a, b)))) return undefined;
      const placed = new Map(rooms.map(room => [room.id, room]));
      if (!doorsOk(placed, together) || !exteriorEntrance(rooms.filter(room => room.position[2] === 0))) return undefined;
      if (unsupportedCells(rooms) > originalUnsupported) return undefined;
      if (floors.some(floor => floorWall(rooms, floor) > originalWall[floor]! || !bedroomsLit(rooms, floor))) return undefined;
      const scores = floors.map(floor => floorScore(rooms, floor, doors));
      if (scores.some(score => !score)) return undefined;
      const key = [...scores.flatMap((score, floor) => floorKey(score!, floorWall(rooms, floor))), stairToLiving(rooms)];
      return { key, scores: scores as Access[] };
    };
    type Scored = NonNullable<ReturnType<typeof evaluate>>;
    // 1. Local search: move a room one cell, turn it, or swap two rooms of the same area on the same floor;
    //    keep the best change that improves the score and passes every rule, until nothing improves.
    function refineRooms(start: SpatialNode[], doors: Map<string, number>, current: Scored) {
      let rooms = start;
      for (let round = 0; round < 40; round++) {
        let bestRooms: SpatialNode[] | undefined, bestScore = current;
        const consider = (candidate: SpatialNode[]) => {
          const scored = evaluate(candidate, doors);
          if (scored && better(scored.key, bestScore.key)) { bestRooms = candidate; bestScore = scored; }
        };
        rooms.forEach((room, i) => {
          const turned = [room.size[1], room.size[0], room.size[2]] as SpatialNode['size'];
          for (const size of room.size[0] === room.size[1] ? [room.size] : [room.size, turned])
            for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
              if (!dx && !dy && size === room.size) continue;
              const next = { ...room, size, position: [room.position[0] + dx, room.position[1] + dy, room.position[2]] as SpatialNode['position'] };
              consider(rooms.map((other, k) => k === i ? next : other));
            }
          rooms.forEach((other, j) => {
            if (j <= i || other.position[2] !== room.position[2] || other.size[2] !== room.size[2] ||
              other.size[0] * other.size[1] !== room.size[0] * room.size[1]) return;
            const a = { ...room, position: other.position, size: other.size }, b = { ...other, position: room.position, size: room.size };
            consider(rooms.map((x, k) => k === i ? a : k === j ? b : x));
          });
        });
        if (!bestRooms) break;
        rooms = bestRooms; current = bestScore;
      }
      return { rooms, current };
    }
    // 2. Door positions (door-to-door distance only): slide each door on a hallway, stair or living-room wall
    //    along its wall in steps of 0.05 (0 to 1), keeping a change only when the score improves.
    const DOOR_STEPS = Array.from({ length: 21 }, (_, i) => i / 20);
    const circulation = new Set([...hallOf.values()].map(hall => hall.id).concat(living.map(room => room.id), stair ? [stair.id] : []));
    const movableDoors = links.filter(edge => circulation.has(edge.source) || circulation.has(edge.target));
    function tuneDoors(rooms: SpatialNode[], doors: Map<string, number>, current: Scored) {
      for (let round = 0; round < 6; round++) {
        let improved = false;
        for (const edge of movableDoors) for (const position of DOOR_STEPS) {
          const trial = new Map(doors).set(pairKey(edge.source, edge.target), position);
          const scored = evaluate(rooms, trial);
          if (scored && better(scored.key, current.key)) { doors = trial; current = scored; improved = true; }
        }
        if (!improved) break;
      }
      return { doors, current };
    }
    // Refine the best plans on four different ground floors (a local search can get stuck), and keep the best result.
    const starts: Plan[] = [];
    const startKeys = new Set<string>();
    for (const plan of [searched, ...candidates.sort((a, b) => better(planKey(a), planKey(b)) ? -1 : better(planKey(b), planKey(a)) ? 1 : 0)]) {
      // Different ground floors give the local search different places to start from.
      const k = JSON.stringify(plan.rooms.filter(room => room.position[2] === 0).map(room => [room.position, room.size]));
      if (startKeys.has(k)) continue;
      startKeys.add(k); starts.push(plan);
      if (starts.length === 4) break;
    }
    let finalRooms = searched.rooms, finalDoors = startDoors;
    let finalScore: Scored | undefined;
    for (const start of starts) {
      let rooms = start.rooms, doors = startDoors;
      let score = evaluate(rooms, doors);
      if (!score) continue;
      for (let cycle = 0; cycle < 2; cycle++) {
        ({ rooms, current: score } = refineRooms(rooms, doors, score));
        if (metric === 'door') ({ doors, current: score } = tuneDoors(rooms, doors, score!));
      }
      if (!finalScore || better(score!.key, finalScore.key)) { finalRooms = rooms; finalDoors = doors; finalScore = score; }
    }
    const chosen: Plan = finalScore
      ? { rooms: finalRooms, ground: finalScore.scores[0]!, upper: finalScore.scores.slice(1), moved: true }
      : searched;
    if (!finalScore) finalDoors = startDoors;

    // ---- operations ------------------------------------------------------------------------
    const operations: SpatialOperation[] = closing.map(edge => ({ op: 'set-edge-custom-attribute', edgeId: edge.id, key: 'doorStatus', value: 'closed' }));
    const moved = chosen.rooms.filter(room => { const old = byId.get(room.id)!; return room.position.some((v, i) => v !== old.position[i]) || room.size.some((v, i) => v !== old.size[i]); });
    if (moved.length) {
      // Park moved rooms on a free level below the building, then put each in its new place.
      const parking = Math.min(...nodes.map(room => room.position[2])) - 1;
      moved.forEach((room, index) => operations.push({ op: 'set-node-geometry', nodeId: room.id, position: [index, 0, parking], size: [1, 1, 1] }));
      for (const room of moved) operations.push({ op: 'set-node-geometry', nodeId: room.id, position: room.position, size: room.size });
    }
    additions.forEach(([source, target], i) => operations.push({ op: 'add-edge', ref: `x2-door-${i}`, source, target, relationship: 'access' }));
    // Door positions that moved away from where they were (new doors start in the middle).
    const doorMoves: string[] = [];
    for (const edge of kept) {
      const value = finalDoors.get(pairKey(edge.source, edge.target)) ?? 0.5;
      if (value === doorPositionOf(edge)) continue;
      operations.push({ op: 'set-edge-custom-attribute', edgeId: edge.id, key: 'doorPosition', value });
      doorMoves.push(`#${edge.source}-#${edge.target} ${value}`);
    }
    additions.forEach(([source, target], i) => {
      const value = finalDoors.get(pairKey(source, target)) ?? 0.5;
      if (value === 0.5) return;
      operations.push({ op: 'set-edge-custom-attribute', edgeId: `x2-door-${i}`, key: 'doorPosition', value });
      doorMoves.push(`#${source}-#${target} ${value}`);
    });
    const walks = (score: Access) => score.bedrooms.map(room => `#${room.id} ${score.distances[room.id]} st/${score.travelMetres[room.id]} m`).join(', ');
    const lines = [
      `Mode: ${mode}; distance ${metric === 'door' ? 'door to door' : 'centre to centre'}.`,
      closing.length ? `Closed ${closing.map(e => `#${e.source}-#${e.target}`).join(', ')}.` : '',
      additions.length ? `New doors: ${additions.map(([a, b]) => `#${a}-#${b}`).join(', ')}.` : '',
      `Moved rooms: ${moved.map(room => '#' + room.id).join(', ') || 'none'}.`,
      doorMoves.length ? `Door positions: ${doorMoves.join(', ')}.` : '',
      `Outer wall: ${floors.map(floor => `Level ${floor} ${floorWall(chosen.rooms, floor)} m (was ${originalWall[floor]} m)`).join(', ')}.`,
      stair ? `Stair to living room: ${stairToLiving(chosen.rooms)} m.` : '',
      `Level 0 to the living room: ${walks(chosen.ground)} (gap ${chosen.ground.distanceGap.toFixed(1)} m).`,
      ...chosen.upper.map((score, i) => score.bedrooms.length ? `Level ${i + 1} to the stair: ${walks(score)} (gap ${score.distanceGap.toFixed(1)} m).` : ''),
    ];
    return { kind: 'transformation', summary: lines.filter(Boolean).join(' '), operations };
  },
});
