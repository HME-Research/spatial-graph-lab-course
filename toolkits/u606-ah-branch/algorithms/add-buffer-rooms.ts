import { defineSpatialAlgorithm, type SpatialNode, type SpatialOperation } from '@student-api';
import { quietRoomCheck } from '../lib/noise';

// Find the horizontal direction from one room to the other across a shared wall.
function sharedWall(a: SpatialNode, b: SpatialNode) {
  if (a.position[2] !== b.position[2]) return;
  for (const axis of [0, 1] as const) {
    const side = axis === 0 ? 1 : 0;
    const overlap = Math.min(a.position[side] + a.size[side], b.position[side] + b.size[side])
      - Math.max(a.position[side], b.position[side]);
    if (overlap <= 0) continue;
    if (a.position[axis] + a.size[axis] === b.position[axis]) return { axis, high: true };
    if (b.position[axis] + b.size[axis] === a.position[axis]) return { axis, high: false };
  }
}

// Divide the original rectangle into a smaller room and a one-cell-deep strip.
function cutStrip(room: SpatialNode, axis: 0 | 1, high: boolean) {
  const position: [number, number, number] = [...room.position];
  const size: [number, number, number] = [...room.size];
  const stripPosition: [number, number, number] = [...position];
  const stripSize: [number, number, number] = [...size];
  size[axis] -= 1;
  stripSize[axis] = 1;
  if (high) stripPosition[axis] += size[axis];
  else position[axis] += 1;
  return { room: { ...room, position, size }, strip: { position: stripPosition, size: stripSize } };
}

export default defineSpatialAlgorithm({
  id: 'add-buffer-rooms',
  label: 'Add buffer rooms',
  run(ctx) {
    // Work on a copy so every cut can be checked before Apply.
    const rooms = new Map(ctx.design.nodes.map(room => [room.id, { ...room, custom: ctx.nodeCustom(room.id) }]));
    const edges = ctx.design.edges.map(edge => ({ id: edge.id, source: edge.source, target: edge.target }));
    // Use the project's Noise level field when present, including for newly added buffers.
    const field = ctx.customFields.nodes.find(item => item.key === 'noiselevel');
    if (!field) {
      return { kind: 'transformation', operations: [], summary: 'This project needs the Noise levels field (noiselevel).' };
    }
    let failures = quietRoomCheck([...rooms.values()], edges).filter(result => !result.pass);
    if (!failures.length) return { kind: 'transformation', operations: [], summary: 'No indoor Quiet room failed. No buffers needed.' };

    // Write the middle level in the format accepted by this project's field.
    let moderate: string | number | undefined = 'Moderate';
    if (field.kind === 'number') moderate = 2;
    if (field.kind === 'text' && [...rooms.values()].some(room => ['1', '2', '3'].includes(String(room.custom.noiselevel).trim()))) moderate = '2';
    if (field.kind === 'enum') moderate = field.values?.find(value => ['2', 'moderate'].includes(value.trim().toLowerCase()));
    if (moderate === undefined) return { kind: 'transformation', operations: [], summary: 'Add a Moderate or 2 choice to Noise levels before placing buffers.' };

    const initiallyFailed = failures.map(f => f.id);
    const operations: SpatialOperation[] = [];
    const deleteIds: number[] = [];
    const placements: string[] = [];
    const refs = new Map<number, string>();
    let next = Math.max(...rooms.keys()) + 1;

    // Try either link on a two-step route if one shared wall is too narrow to cut.
    while (failures.length) {
      let placed = false;
      for (const failure of failures) {
        for (let step = 0; step < failure.steps; step++) {
          const a = rooms.get(failure.route[step]!)!;
          const b = rooms.get(failure.route[step + 1]!)!;
          const wall = sharedWall(a, b);
          if (!wall || refs.has(a.id) || refs.has(b.id)) continue;
          const direct = failure.steps === 1;
          const cutA = a.size[wall.axis] > 1;
          const cutB = b.size[wall.axis] > 1;
          if (direct ? !(cutA && cutB) : !(cutA || cutB)) continue;

          // Direct neighbours each contribute a strip. A two-step route needs just one.
          const donors: ReturnType<typeof cutStrip>[] = [];
          if (cutA) donors.push(cutStrip(a, wall.axis, wall.high));
          if (direct || !cutA) donors.push(cutStrip(b, wall.axis, !wall.high));
          // Keep access doors from earlier buffer placements on a shared wall.
          const afterCut = (id: number) => donors.find(cut => cut.room.id === id)?.room ?? rooms.get(id)!;
          if (edges.some(e => e.id === 0 && !sharedWall(afterCut(e.source), afterCut(e.target)))) continue;
          const chain = [a.id];
          for (const cut of donors) {
            const { id, position, size } = cut.room;
            rooms.set(id, cut.room);
            operations.push({ op: 'set-node-geometry', nodeId: id, position, size });
            const buffer = { id: next++, function: 'buffer-room', custom: { noiselevel: moderate }, ...cut.strip };
            const ref = 'buffer-' + (refs.size + 1);
            refs.set(buffer.id, ref);
            rooms.set(buffer.id, buffer);
            operations.push({ op: 'add-node', ref, function: buffer.function, ...cut.strip, custom: buffer.custom });
            placements.push(`${ref} in the strip from #${id} facing #${id === a.id ? b.id : a.id}`);
            chain.push(buffer.id);
          }

          // Model deletion of the old shortcut and join the new shared walls with access doors.
          const index = edges.findIndex(e => (e.source === a.id && e.target === b.id) || (e.source === b.id && e.target === a.id));
          deleteIds.push(edges.splice(index, 1)[0]!.id);
          chain.push(b.id);
          for (let i = 1; i < chain.length; i++) {
            const source = chain[i - 1]!;
            const target = chain[i]!;
            edges.push({ id: 0, source, target });
            operations.push({ op: 'add-edge', source: refs.get(source) ?? source, target: refs.get(target) ?? target, relationship: 'access' });
          }
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) break;
      failures = quietRoomCheck([...rooms.values()], edges).filter(result => !result.pass);
    }

    // Report only rooms that will pass once the listed shortcuts are manually removed.
    const blocked = new Set(failures.map(f => f.id));
    const passed = initiallyFailed.filter(id => !blocked.has(id));
    const pending = blocked.size ? ` Still failing: ${[...blocked].join(', ')}. These routes need a suitable shared wall and room depth for an interior strip.` : '';
    const actions = deleteIds.length ? ` After Apply, delete original edges ${deleteIds.join(', ')}. Then rerun Quiet room check. Predicted passes: ${passed.join(', ') || 'none'}.` : '';
    const totals = `Buffers to add: ${refs.size}.`;
    const summary = [totals, ...placements].join(' ') + actions + pending;
    const compact = totals + actions + pending;
    return { kind: 'transformation', operations, summary: summary.length <= 2000 ? summary : compact.length <= 2000 ? compact :
      `${totals} See positions in the preview. After Apply, delete the original shortcut between the existing endpoints of each new buffer chain. Rerun Quiet room check. Predicted passes among previously failed rooms: ${passed.length}. Still failing: ${blocked.size}.` };
  },
});
