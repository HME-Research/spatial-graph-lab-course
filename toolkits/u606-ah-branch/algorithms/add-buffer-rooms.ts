import { defineSpatialAlgorithm, type GridCoord, type SpatialOperation, type SpatialNode, type SpatialEdge } from '@student-api';
import { quietRoomCheck } from '../lib/noise';

type PlannedEdge = Pick<SpatialEdge, 'source' | 'target' | 'relationship' | 'corridor'> & { originalId?: number };

function nearestFreeCell(quiet: SpatialNode, neighbour: SpatialNode, occupied: (cell: GridCoord) => boolean): GridCoord {
  const [left, bottom, floor] = quiet.position;
  const right = left + quiet.size[0] - 1;
  const top = bottom + quiet.size[1] - 1;
  const targetX = neighbour.position[0] + (neighbour.size[0] - 1) / 2;
  const targetY = neighbour.position[1] + (neighbour.size[1] - 1) / 2;

  // Try wall-adjacent cells first, then search one grid step farther from the room.
  for (let gap = 1; ; gap++) {
    let best: GridCoord | undefined;
    let bestDistance = Infinity;
    function consider(x: number, y: number) {
      const cell: GridCoord = [x, y, floor];
      if (occupied(cell)) return;
      // Prefer the free cell facing the other end of the connection.
      const distance = (x - targetX) ** 2 + (y - targetY) ** 2;
      if (distance < bestDistance) {
        best = cell;
        bestDistance = distance;
      }
    }
    for (let x = left - gap; x <= right + gap; x++) {
      const dy = gap - Math.max(left - x, x - right, 0);
      if (dy === 0) {
        for (let y = bottom; y <= top; y++) consider(x, y);
      } else {
        consider(x, bottom - dy);
        consider(x, top + dy);
      }
    }
    if (best) return best;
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
    let failures = quietRoomCheck(rooms, edges).filter(result => !result.pass);
    if (!failures.length) return { kind: 'transformation', operations: [], summary: 'No indoor Quiet room failed. No buffers needed.' };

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

    // Split the first edge on the lowest-ID failure's saved route, then recheck all Quiet rooms.
    while (failures.length) {
      const first = failures[0]!;
      const quiet = byId.get(first.id)!;
      const neighbour = first.route[1]!;
      const index = edges.findIndex(edge => (edge.source === quiet.id && edge.target === neighbour)
        || (edge.source === neighbour && edge.target === quiet.id));
      const edge = edges.splice(index, 1)[0]!;

      // Place the buffer on the Quiet room's floor and reserve its cell for this preview.
      const position = nearestFreeCell(quiet, byId.get(neighbour)!,
        cell => ctx.nodeAt(cell) !== undefined || reserved.has(cell.join(',')));
      reserved.add(position.join(','));
      const buffer: SpatialNode = { id: next++, function: 'buffer-room', position, size: [1, 1, 1], custom: { noiselevel: moderate } };
      rooms.push(buffer);
      byId.set(buffer.id, buffer);
      const ref = 'buffer-' + (refs.size + 1);
      refs.set(buffer.id, ref);
      operations.push({ op: 'add-node', ref, function: buffer.function, position, custom: buffer.custom });
      placements.push(`${ref} at (${position.join(',')}) by Quiet room #${first.id}`);

      // Record each original shortcut once. Splitting a planned edge only revises our copy.
      if (edge.originalId !== undefined) deletions.push(`edge #${edge.originalId} (${name(edge.source)} to ${name(edge.target)})`);
      const { source, target, relationship, corridor } = edge;
      edges.push({ source, target: buffer.id, relationship, corridor }, { source: buffer.id, target, relationship, corridor });
      failures = quietRoomCheck(rooms, edges).filter(result => !result.pass);
    }

    // Emit only the final replacement chains: intermediate shortcuts must never be added.
    for (const edge of edges) {
      if (edge.originalId !== undefined) continue;
      operations.push({ op: 'add-edge', source: refs.get(edge.source) ?? edge.source,
        target: refs.get(edge.target) ?? edge.target, relationship: edge.relationship,
        ...(edge.corridor && { corridor: edge.corridor }) });
    }
    const summary = [
      `Buffers to add: ${refs.size}. ${placements.join('; ')}.`,
      `After Apply, manually delete ${deletions.join(', ')}.`,
      `Predicted to pass after deletion: ${originallyFailed.join(', ')}. Run Quiet room check again to verify.`,
    ].join(' ');
    if (summary.length <= 2000) return { kind: 'transformation', operations, summary };

    // For a large plan the operation list supplies the buffer positions and replacement links.
    const short = `Buffers to add: ${refs.size}. See placements in the preview. After Apply, delete original edges ${deletions.map(edge => edge.split(' ')[1]).join(', ')}. Quiet rooms predicted to pass: ${originallyFailed.join(', ')}.`;
    return { kind: 'transformation', operations, summary: short.length <= 2000 ? short :
      `Buffers to add: ${refs.size}. See positions in the preview. After Apply, delete the original direct link between the two existing endpoints of each new buffer chain. All ${originallyFailed.length} previously failed Quiet rooms should then pass. Rerun Quiet room check to verify.` };
  },
});
