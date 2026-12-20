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

    // Search routes that still lack a buffer, including when this transform is run again.
    const unbufferedFailures = () => quietRoomCheck([...rooms.values()], edges.filter(edge =>
      rooms.get(edge.source)!.function !== 'buffer-room' && rooms.get(edge.target)!.function !== 'buffer-room'))
      .filter(result => !result.pass);
    failures = unbufferedFailures();
    // Try either link on a two-step route if one shared wall is too narrow to cut.
    while (failures.length) {
      let placed = false;
      for (const failure of failures) {
        for (let step = 0; step < failure.steps; step++) {
          const a = rooms.get(failure.route[step]!)!;
          const b = rooms.get(failure.route[step + 1]!)!;
          const wall = sharedWall(a, b);
          if (!wall || refs.has(a.id) || refs.has(b.id)) continue;
          // Take one strip from the larger floor area. For ties, prefer fewer displaced doors.
          const area = (room: SpatialNode) => room.size[0] * room.size[1];
          const candidates = [a, b].filter(room =>
            area(room) >= Math.max(area(a), area(b)) && room.size[wall.axis] > 1);
          const cuts = candidates.map(donor => {
            const other = donor.id === a.id ? b : a;
            const cut = cutStrip(donor, wall.axis, donor.id === a.id ? wall.high : !wall.high);
            // Find neighbours whose original door now opens onto the buffer strip.
            const displaced = edges.filter(edge => {
              if (edge.source !== donor.id && edge.target !== donor.id) return false;
              const neighbour = rooms.get(edge.source === donor.id ? edge.target : edge.source)!;
              return neighbour.id !== other.id && sharedWall(donor, neighbour) && !sharedWall(cut.room, neighbour);
            });
            return { cut, displaced };
          }).filter(plan => plan.displaced.every(edge => edge.id !== 0));
          cuts.sort((x, y) => x.displaced.length - y.displaced.length || Number(x.cut.room.id === failure.id) - Number(y.cut.room.id === failure.id));
          const plan = cuts[0];
          if (!plan) continue;

          // The strip fills the donor's former wall and touches the room on each side.
          const { room: donor, strip: { position, size } } = plan.cut;
          rooms.set(donor.id, donor);
          operations.push({ op: 'set-node-geometry', nodeId: donor.id, position: donor.position, size: donor.size });
          const buffer = { id: next++, function: 'buffer-room', custom: { noiselevel: moderate }, position, size };
          const ref = 'buffer-' + (refs.size + 1);
          refs.set(buffer.id, ref);
          rooms.set(buffer.id, buffer);
          operations.push({ op: 'add-node', ref, function: buffer.function, position, size, custom: buffer.custom });
          placements.push(`${ref} from #${donor.id}, between #${a.id} and #${b.id}.`);

          // Model deletion of the old shortcut and join the new shared walls with access doors.
          const index = edges.findIndex(e => (e.source === a.id && e.target === b.id) || (e.source === b.id && e.target === a.id));
          deleteIds.push(edges.splice(index, 1)[0]!.id);
          const chain = [a.id, buffer.id, b.id];
          for (let i = 1; i < chain.length; i++) {
            const source = chain[i - 1]!;
            const target = chain[i]!;
            edges.push({ id: 0, source, target });
            operations.push({ op: 'add-edge', source: refs.get(source) ?? source, target: refs.get(target) ?? target, relationship: 'access' });
          }
          // Route displaced doors through the buffer's touching wall to avoid a new corridor.
          for (const edge of plan.displaced) {
            const neighbour = edge.source === donor.id ? edge.target : edge.source;
            edges.splice(edges.indexOf(edge), 1);
            deleteIds.push(edge.id);
            edges.push({ id: 0, source: buffer.id, target: neighbour });
            operations.push({ op: 'add-edge', source: ref, target: neighbour, relationship: 'access' });
            placements.push(`Door to #${neighbour} moves to ${ref}.`);
          }
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) break;
      failures = unbufferedFailures();
    }

    // Report only rooms that will pass once the listed shortcuts are manually removed.
    const blocked = new Set(quietRoomCheck([...rooms.values()], edges).filter(f => !f.pass).map(f => f.id));
    const passed = initiallyFailed.filter(id => !blocked.has(id));
    const pending = blocked.size ? ` Still within two steps of a Loud room: ${[...blocked].join(', ')}. A single buffer on a direct route gives two steps.` : '';
    const actions = deleteIds.length ? ` After Apply, delete original edges ${deleteIds.join(', ')}. Then rerun Quiet room check. Predicted passes: ${passed.join(', ') || 'none'}.` : '';
    const totals = `Buffers to add: ${refs.size}.`;
    const summary = [totals, ...placements].join(' ') + actions + pending;
    const compact = totals + actions + pending;
    return { kind: 'transformation', operations, summary: summary.length <= 2000 ? summary : compact.length <= 2000 ? compact :
      `${totals} See positions and access links in the preview. After Apply, remove the original links from each resized room to the neighbours now reached through its new buffer. Rerun Quiet room check. Predicted passes among previously failed rooms: ${passed.length}. Still failing: ${blocked.size}.` };
  },
});
