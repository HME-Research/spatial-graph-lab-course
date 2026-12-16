import { defineSpatialAlgorithm, type GridCoord, type SpatialOperation, type SpatialNode, type SpatialEdge } from '@student-api';
import { quietRoomCheck } from '../lib/noise';

type PlannedEdge = Pick<SpatialEdge, 'source' | 'target' | 'relationship' | 'corridor'> & { originalId?: number };

function nearestFreeCell(a: SpatialNode, b: SpatialNode, floor: number, occupied: (cell: GridCoord) => boolean): GridCoord {
  // Express the midpoint of the two room centres in single-cell centre coordinates.
  const midpoint = (axis: 0 | 1) =>
    (a.position[axis] + b.position[axis]) / 2 + (a.size[axis] + b.size[axis] - 2) / 4;
  const x = midpoint(0);
  const y = midpoint(1);
  const cx = Math.round(x);
  const cy = Math.round(y);
  let best: GridCoord | undefined;
  let bestDistance = Infinity;

  // Inspect successive square borders, comparing true squared distance and then x and y.
  function consider(i: number, j: number) {
    const cell: GridCoord = [i, j, floor];
    const distance = (i - x) ** 2 + (j - y) ** 2;
    if (occupied(cell)) return;
    if (distance < bestDistance || (distance === bestDistance && best &&
      (i < best[0] || (i === best[0] && j < best[1])))) {
      best = cell;
      bestDistance = distance;
    }
  }
  for (let radius = 0; ; radius++) {
    for (let i = cx - radius; i <= cx + radius; i++) {
      consider(i, cy - radius);
      if (radius > 0) consider(i, cy + radius);
    }
    for (let j = cy - radius + 1; j < cy + radius; j++) {
      consider(cx - radius, j);
      consider(cx + radius, j);
    }
    // After this bound even the closest unvisited cell is farther away.
    if (best && bestDistance < (radius + 0.5) ** 2) return best;
  }
}

export default defineSpatialAlgorithm({
  id: 'add-buffer-rooms',
  label: 'Add buffer rooms',
  run(ctx) {
    // Copy the rooms with their effective noise levels so edits in Properties take priority.
    const rooms: SpatialNode[] = ctx.design.nodes.map(room => ({ ...room, custom: ctx.nodeCustom(room.id) }));
    const byId = new Map(rooms.map(room => [room.id, room]));
    const edges: PlannedEdge[] = ctx.design.edges.map(edge => ({ ...edge, originalId: edge.id }));
    // Use the project's Noise level field when present, including for newly added buffers.
    const field = ctx.customFields.nodes.find(item => item.key === 'noiselevel');
    if (!field) {
      return { kind: 'transformation', operations: [], summary: 'This project needs the Noise levels field (noiselevel).' };
    }
    const allFailures = quietRoomCheck(rooms, edges).filter(result => !result.pass);
    // A Moderate buffer beside a Loud room will fail too. Never insert another buffer for it.
    const targets = new Set(allFailures.filter(result => byId.get(result.id)!.function !== 'buffer-room').map(result => result.id));
    let failures = allFailures.filter(result => targets.has(result.id));
    if (allFailures.length && !failures.length) return { kind: 'transformation', operations: [], summary: 'Only buffer rooms fail. Adding another Moderate buffer would repeat the same one-step failure.' };
    if (!failures.length) return { kind: 'transformation', operations: [], summary: 'No indoor Quiet or Moderate room failed. No buffers needed.' };

    // Write the middle level in the format accepted by this project's field.
    let moderate: string | number | undefined = 'Moderate';
    if (field.kind === 'number') moderate = 2;
    if (field.kind === 'text' && rooms.some(room => ['1', '2', '3'].includes(String(room.custom.noiselevel).trim()))) moderate = '2';
    if (field.kind === 'enum') moderate = field.values?.find(value => ['2', 'moderate'].includes(value.trim().toLowerCase()));
    if (moderate === undefined) return { kind: 'transformation', operations: [], summary: 'Add a Moderate or 2 choice to Noise levels before placing buffers.' };

    // Temporary numbers keep planned rooms in creation order. Only refs are sent to the app.
    const originallyFailed = failures.map(result => '#' + result.id);
    let next = Math.max(...byId.keys()) + 1;
    const refs = new Map<number, string>();
    const reserved = new Set<string>();
    const deletions: string[] = [];
    const placements: string[] = [];
    const operations: SpatialOperation[] = [];
    const name = (id: number) => refs.get(id) ?? '#' + id;

    // Split the last edge on the lowest-ID failure's saved route, then recheck all Quiet rooms.
    while (failures.length) {
      const first = failures[0]!;
      const loud = first.route[first.route.length - 1]!;
      const before = first.route[first.route.length - 2]!;
      const index = edges.findIndex(edge => (edge.source === before && edge.target === loud)
        || (edge.source === loud && edge.target === before));
      const edge = edges.splice(index, 1)[0]!;

      // Place the buffer on the Quiet room's floor and reserve its cell for this preview.
      const position = nearestFreeCell(byId.get(before)!, byId.get(loud)!, byId.get(first.id)!.position[2],
        cell => ctx.nodeAt(cell) !== undefined || reserved.has(cell.join(',')));
      reserved.add(position.join(','));
      const buffer: SpatialNode = { id: next++, function: 'buffer-room', position, size: [1, 1, 1], custom: { noiselevel: moderate } };
      rooms.push(buffer);
      byId.set(buffer.id, buffer);
      const ref = 'buffer-' + (refs.size + 1);
      refs.set(buffer.id, ref);
      operations.push({ op: 'add-node', ref, function: buffer.function, position, custom: buffer.custom });
      placements.push(`${ref} between ${name(before)} and ${name(loud)}`);

      // Record each original shortcut once. Splitting a planned edge only revises our copy.
      if (edge.originalId !== undefined) deletions.push(`edge #${edge.originalId} (${name(edge.source)} to ${name(edge.target)})`);
      const { source, target, relationship, corridor } = edge;
      edges.push({ source, target: buffer.id, relationship, corridor }, { source: buffer.id, target, relationship, corridor });
      failures = quietRoomCheck(rooms, edges).filter(result => !result.pass && targets.has(result.id));
    }

    // Emit only the final replacement chains: intermediate shortcuts must never be added.
    for (const edge of edges) {
      if (edge.originalId !== undefined) continue;
      operations.push({ op: 'add-edge', source: refs.get(edge.source) ?? edge.source,
        target: refs.get(edge.target) ?? edge.target, relationship: edge.relationship,
        ...(edge.corridor && { corridor: edge.corridor }) });
    }
    return { kind: 'transformation', operations, summary: [
      `Buffers to add: ${refs.size}. ${placements.join('; ')}.`,
      `After Apply, manually delete ${deletions.join(', ')}.`,
      `Predicted to pass after deletion: ${originallyFailed.join(', ')}. Moderate buffers beside Loud rooms will fail. Run Quiet room check again to verify.`,
    ].join(' ') };
  },
});
