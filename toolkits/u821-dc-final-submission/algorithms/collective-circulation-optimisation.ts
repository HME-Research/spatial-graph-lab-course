import { defineSpatialAlgorithm, type SpatialNode, type SpatialOperation } from '@student-api';
import { collectiveAccess, type CollectiveLink } from '../lib/collective-access';
import { seededRandom } from '../lib/family-house-layouts';

type Pair = [number, number];
type Box = Pick<SpatialNode, 'position' | 'size'>;

// A shared face has positive area, not just a corner or line.
function overlap(a: Box, b: Box, axis: number) {
  return Math.min(a.position[axis]! + a.size[axis]!, b.position[axis]! + b.size[axis]!) -
    Math.max(a.position[axis]!, b.position[axis]!);
}
function touches(a: Box, b: Box) {
  const lengths = [0, 1, 2].map(axis => overlap(a, b, axis));
  return lengths.filter(length => length === 0).length === 1 && lengths.every(length => length >= 0);
}
function overlaps(a: Box, b: Box) {
  return [0, 1, 2].every(axis => overlap(a, b, axis) > 0);
}
function wall(a: Box, b: Box) {
  return touches(a, b) && overlap(a, b, 2) > 0;
}
function pairKey(a: number, b: number) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

// Generate possible positions along a linked room, preserving storey and room dimensions.
function adjacentPositions(room: SpatialNode, anchor: SpatialNode): SpatialNode['position'][] {
  const [x, y, z] = anchor.position;
  const [aw, ah, az] = anchor.size;
  const [w, h, height] = room.size;
  const floor = room.position[2];
  const positions: SpatialNode['position'][] = [];
  if (floor < z + az && floor + height > z) {
    for (let offset = 1 - h; offset < ah; offset++) {
      positions.push([x - w, y + offset, floor], [x + aw, y + offset, floor]);
    }
    for (let offset = 1 - w; offset < aw; offset++) {
      positions.push([x + offset, y - h, floor], [x + offset, y + ah, floor]);
    }
  } else if (floor === z + az || floor + height === z) {
    // A pre-existing vertical connection may be retained through an overlapping floor face.
    for (let dx = 1 - w; dx < aw; dx++) {
      for (let dy = 1 - h; dy < ah; dy++) positions.push([x + dx, y + dy, floor]);
    }
  }
  return positions;
}

// Test a whole candidate without changing the open project.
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

// Preserve the original amount of unsupported upper-floor area.
function unsupportedCells(nodes: readonly SpatialNode[]) {
  const floor = Math.min(...nodes.map(room => room.position[2]));
  let count = 0;
  for (const room of nodes) {
    const [x, y, z] = room.position;
    if (z <= floor) continue;
    for (let dx = 0; dx < room.size[0]; dx++) for (let dy = 0; dy < room.size[1]; dy++) {
      if (!nodes.some(below => below.position[2] + below.size[2] === z &&
        x + dx >= below.position[0] && x + dx < below.position[0] + below.size[0] &&
        y + dy >= below.position[1] && y + dy < below.position[1] + below.size[1])) count++;
    }
  }
  return count;
}

export default defineSpatialAlgorithm({
  id: 'collective-circulation-optimisation',
  label: 'Collective Circulation Optimisation (X)',
  parameters: {
    limit: { kind: 'number', label: 'Maximum steps to living room', min: 1, max: 10, default: 2 },
    moveRooms: { kind: 'boolean', label: 'Allow room repositioning', default: true },
    seed: { kind: 'number', label: 'Search seed', min: 0, max: 4294967295, default: 1 },
    attempts: { kind: 'number', label: 'Layout search attempts', min: 1, max: 2000, default: 1000 },
  },
  run(ctx) {
    const noChange = (summary: string) => ({ kind: 'transformation' as const, summary, operations: [] });
    const limit = ctx.params.limit ?? 2;
    if (!Number.isInteger(limit)) return noChange('Use a whole-number step limit.');
    const nodes = ctx.design.nodes.map(room => ({ ...room, custom: ctx.nodeCustom(room.id) }));
    const edges = ctx.design.edges;
    if (edges.some(edge => !ctx.touches(edge.source, edge.target) || ctx.metrics.value('resolution-status', edge.id) === 'unresolved')) {
      return noChange('Correct indirect or unresolved links before optimisation.');
    }
    const baseline = collectiveAccess(nodes, edges, limit);
    if (!baseline.bedrooms.length || !baseline.living.length) return noChange('Define bedrooms and enable Collective Access on a living room first.');
    const existing = new Set(edges.map(edge => pairKey(edge.source, edge.target)));
    const adjusted = new Set(nodes.filter(room => ctx.metrics.value('boundary-adjusted', room.id) === true).map(room => room.id));
    const halls = nodes.filter(room => room.function === 'hallway' && baseline.shared.has(room.id));
    if (!halls.length) return noChange('Enable Collective Access on a Hallway first.');
    const hallIds = new Set(halls.map(room => room.id));
    const bedrooms = new Set(baseline.bedrooms.map(room => room.id));

    // Bedroom doors must lead only to a hallway. The API cannot remove existing doors.
    const conflicts = edges.filter(edge =>
      (bedrooms.has(edge.source) && (!hallIds.has(edge.target) || edge.relationship !== 'access')) ||
      (bedrooms.has(edge.target) && (!hallIds.has(edge.source) || edge.relationship !== 'access')));
    if (conflicts.length) return noChange(
      `Hallway-only rule: remove conflicting bedroom links manually in the copy: ${conflicts.map(edge => `#${edge.source}-#${edge.target}`).join(', ')}. Then run X again.`);

    // Add missing hallway doors for bedrooms, shared bathrooms and laundry rooms.
    const requiredAdds: Pair[] = [];
    const centerDistance = (a: SpatialNode, b: SpatialNode) => Math.hypot(...[0, 1, 2].map(axis =>
      a.position[axis]! + a.size[axis]! / 2 - b.position[axis]! - b.size[axis]! / 2));
    const closest = (room: SpatialNode, candidates: SpatialNode[]) =>
      candidates.slice().sort((a, b) => centerDistance(room, a) - centerDistance(room, b) || a.id - b.id)[0];
    const addRequired = (a: number, b: number) => {
      if (!existing.has(pairKey(a, b)) && !requiredAdds.some(([x, y]) => pairKey(x, y) === pairKey(a, b))) requiredAdds.push([a, b]);
    };
    const destinations = nodes.filter(room => bedrooms.has(room.id) ||
      ((room.function === 'bathroom' || room.function === 'laundry-room' || room.function === 'utility-room') && baseline.shared.has(room.id)));
    for (const room of destinations) {
      const local = halls.filter(hall => overlap(room, hall, 2) > 0);
      if (!local.length) return noChange(`Room #${room.id} needs a collective Hallway on its floor.`);
      if (!local.some(hall => existing.has(pairKey(room.id, hall.id)))) addRequired(room.id, closest(room, local)!.id);
    }
    // Each hallway connects directly to a local living room if one exists.
    for (const hall of halls) {
      const local = baseline.living.filter(room => overlap(hall, room, 2) > 0);
      if (local.length && !local.some(room => existing.has(pairKey(hall.id, room.id)))) addRequired(hall.id, closest(hall, local)!.id);
    }
    if (requiredAdds.some(([a, b]) => adjusted.has(a) || adjusted.has(b))) {
      return noChange('Clear adjusted boundaries on rooms requiring new hallway doors first.');
    }
    const requiredEdges: CollectiveLink[] = [...edges, ...requiredAdds.map(([source, target], index) => ({ source, target, id: -index - 1 }))];
    const required: Pair[] = requiredEdges.map(edge => [edge.source, edge.target]);
    // The new hallway links must reconnect every room to the entrance.
    const entrance = nodes.find(room => room.function === 'main-entrance');
    if (!entrance) return noChange('A Main Entrance is required.');
    const reachable = new Set([entrance.id]);
    for (const id of reachable) for (const [a, b] of required) {
      if (a === id) reachable.add(b);
      if (b === id) reachable.add(a);
    }
    if (reachable.size !== nodes.length) return noChange('The proposed hallway links would leave part of the design disconnected.');

    type Result = ReturnType<typeof collectiveAccess>;
    // Prefer equal step counts, then equal metric distances, then shorter total travel.
    function better(a: Result, b: Result) {
      const first = [a.unreachable, -a.covered, a.gap, a.distanceGap, a.total, a.totalMetres];
      const second = [b.unreachable, -b.covered, b.gap, b.distanceGap, b.total, b.totalMetres];
      for (let i = 0; i < first.length; i++) {
        if (first[i] !== second[i]) return first[i]! < second[i]!;
      }
      return false;
    }
    let best: { rooms: SpatialNode[]; added: Pair[]; result: Result; moved: boolean } | undefined;
    // Accept only layouts that realise all required hallway doors and preserve old links.
    function consider(rooms: SpatialNode[], moved: boolean) {
      const byId = new Map(rooms.map(room => [room.id, room]));
      if (requiredAdds.some(([a, b]) => !wall(byId.get(a)!, byId.get(b)!))) return;
      if (edges.some(edge => !touches(byId.get(edge.source)!, byId.get(edge.target)!))) return;
      const result = collectiveAccess(rooms, requiredEdges, limit);
      if (result.unreachable || !result.bedrooms.every(room => hallIds.has(result.nextRoom.get(room.id)?.node ?? -1))) return;
      if (!requiredAdds.length && !better(result, baseline)) return;
      const tied = best && !better(best.result, result) && !better(result, best.result);
      if (!best || better(result, best.result) || (tied && !moved && best.moved)) {
        best = { rooms, added: requiredAdds, result, moved };
      }
    }
    consider(nodes, false);

    // Search alternative layouts if permitted; keep every room's size, floor and existing links.
    const canMove = (ctx.params.moveRooms ?? true) && adjusted.size === 0;
    const originalUnsupported = unsupportedCells(nodes);
    const random = seededRandom(ctx.params.seed ?? 1);
    const pick = (count: number) => Math.floor(random() * count);
    const start = halls[0]!;
    if (canMove) for (let attempt = 0; attempt < (ctx.params.attempts ?? 1000); attempt++) {
      const placed = new Map<number, SpatialNode>([[start.id, start]]);
      const remaining = nodes.filter(room => room.id !== start.id);
      // Grow from the communal room, checking all already-placed required neighbours.
      while (remaining.length) {
        const options = remaining.map(room => ({ room, neighbours: required.flatMap(([a, b]) =>
          a === room.id && placed.has(b) ? [placed.get(b)!] : b === room.id && placed.has(a) ? [placed.get(a)!] : []) }));
        const most = Math.max(...options.map(option => option.neighbours.length));
        if (!most) break;
        const eligible = options.filter(option => option.neighbours.length === most);
        const { room, neighbours } = eligible[pick(eligible.length)]!;
        const [w, h, z] = room.size;
        const sized = pick(2) ? { ...room, size: [h, w, z] as SpatialNode['size'] } : room;
        const positions = adjacentPositions(sized, neighbours[0]!);
        const free = positions.map(position => ({ ...sized, position })).filter(candidate =>
          neighbours.every(anchor => touches(candidate, anchor)) &&
          [...placed.values()].every(other => !overlaps(candidate, other)));
        if (!free.length) break;
        placed.set(room.id, free[pick(free.length)]!);
        remaining.splice(remaining.findIndex(other => other.id === room.id), 1);
      }
      if (remaining.length) continue;
      const candidate = nodes.map(room => placed.get(room.id)!);
      if (!exteriorEntrance(candidate) || unsupportedCells(candidate) > originalUnsupported) continue;
      consider(candidate, true);
    }
    if (!best) return noChange('No accessibility improvement found within the selected privacy and geometry constraints.');
    const chosen = best;
    const operations: SpatialOperation[] = [];
    if (chosen.moved) {
      // Use a free temporary level below all rooms, then restore each room to its original floor.
      const temporaryLevel = Math.min(...nodes.map(room => room.position[2])) - 1;
      for (const [index, room] of nodes.entries()) operations.push({ op: 'set-node-geometry', nodeId: room.id, position: [index, 0, temporaryLevel], size: [1, 1, 1] });
      for (const room of chosen.rooms) operations.push({ op: 'set-node-geometry', nodeId: room.id, position: room.position, size: room.size });
    }
    for (const [source, target] of chosen.added) operations.push({ op: 'add-edge', source, target, relationship: 'access' });
    return { kind: 'transformation', summary: `Coverage ${baseline.percentage}% → ${chosen.result.percentage}%; depth gap ${baseline.gap} → ${chosen.result.gap}; distance gap ${baseline.distanceGap.toFixed(1)} → ${chosen.result.distanceGap.toFixed(1)} m; unreachable ${baseline.unreachable} → ${chosen.result.unreachable}. ${chosen.added.length} access door(s)${chosen.moved ? ', rooms repositioned' : ''}. Review privacy.`, operations };
  },
});
