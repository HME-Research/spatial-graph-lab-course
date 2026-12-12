import { defineSpatialAlgorithm, type SpatialAlgorithmContext, type SpatialNode } from '@student-api';
import { hasOppositeWindows, oppositePairs, windows, type Wall } from '../lib/openings';

// Find compass walls with at least one face exposed to an empty grid cell.
function exposedWalls(room: SpatialNode, ctx: SpatialAlgorithmContext) {
  const [x, y, z] = room.position;
  const [width, depth, height] = room.size;
  const free = new Set<Wall>();
  let emptyFaces = 0;
  for (const direction of ['N', 'E', 'S', 'W'] as const) {
    const eastWest = direction === 'E' || direction === 'W';
    for (let level = z; level < z + height; level++) {
      for (let offset = 0; offset < (eastWest ? depth : width); offset++) {
        const column = eastWest ? (direction === 'E' ? x + width : x - 1) : x + offset;
        const row = eastWest ? y + offset : (direction === 'N' ? y + depth : y - 1);
        if (ctx.nodeAt([column, row, level]) === undefined) {
          free.add(direction);
          emptyFaces++;
        }
      }
    }
  }

  // If a generated connector covers an unidentified face, skip this room's proposals.
  if (ctx.metrics.value('exposed-facade-area', room.id) !== emptyFaces * 9) free.clear();
  return free;
}

export default defineSpatialAlgorithm({
  id: 'optimise-ventilation',
  label: 'Ventilation optimisation',
  run(ctx) {
    // New window records use the editable wall list in Properties.
    if (!ctx.customFields.nodes.some(field => field.key === 'windowWalls')) {
      return { kind: 'transformation', operations: [], summary: 'Open this design in a project with the updated window fields.' };
    }
    for (const room of ctx.design.nodes) {
      if (room.function === 'outdoor') continue;
      const { count, walls } = windows({ ...room, custom: ctx.nodeCustom(room.id) });
      if (hasOppositeWindows(walls)) continue;

      // Keep earlier surveys intact if they contain windows whose walls have not been entered.
      if (count > walls.length) continue;
      const free = exposedWalls(room, ctx);
      const choices = oppositePairs.map(pair => pair.filter(wall => !walls.includes(wall)))
        .filter(missing => missing.every(wall => free.has(wall)));
      const added = choices.sort((a, b) => a.length - b.length)[0];
      if (!added) continue;

      // Preview the smallest addition that makes an opposite pair in this room.
      return { kind: 'transformation',
        operations: [{ op: 'set-node-custom-attribute', nodeId: room.id, key: 'windowWalls', value: [...walls, ...added].join(', ') }],
        summary: `Room ${room.id}: add ${added.join(' and ')} to the window list to complete an opposite pair.` };
    }
    return { kind: 'transformation', operations: [],
      summary: 'No suitable exposed-wall addition found. Check any incomplete window records in Properties.' };
  },
});
