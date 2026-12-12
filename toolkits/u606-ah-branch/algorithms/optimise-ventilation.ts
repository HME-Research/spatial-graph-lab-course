import { defineSpatialAlgorithm, type SpatialAlgorithmContext, type SpatialNode, type SpatialOperation } from '@student-api';
import { canPass, network } from '../lib/network';
import { bearings, directions, openingDirections, windowCount, type Direction } from '../lib/openings';

// Inspect only the four vertical walls. A shared edge, corner or floor cannot host a wall opening.
function wallOptions(room: SpatialNode, ctx: SpatialAlgorithmContext) {
  const [x, y, z] = room.position;
  const [width, depth, height] = room.size;
  const free = new Set<Direction>();
  const neighbours = new Set<number>();
  let emptyFaces = 0;
  for (const direction of directions) {
    const eastWest = direction === 'E' || direction === 'W';
    for (let level = z; level < z + height; level++) {
      for (let offset = 0; offset < (eastWest ? depth : width); offset++) {
        const column = eastWest ? (direction === 'E' ? x + width : x - 1) : x + offset;
        const row = eastWest ? y + offset : (direction === 'N' ? y + depth : y - 1);
        const neighbour = ctx.nodeAt([column, row, level]);
        if (neighbour === undefined) {
          free.add(direction);
          emptyFaces++;
        } else neighbours.add(neighbour);
      }
    }
  }

  // Generated connectors can cover empty grid faces. Only propose windows when exposure is certain.
  if (ctx.metrics.value('exposed-facade-area', room.id) !== emptyFaces * 9) free.clear();
  return { free, neighbours };
}

type Option = { end: number; direction?: Direction; neighbour?: number };

export default defineSpatialAlgorithm({
  id: 'optimise-ventilation',
  label: 'Ventilation optimisation',
  run(ctx) {
    // Use the same effective Properties values and path test as the analysis.
    const nodes = ctx.design.nodes.map(room => ({ ...room, custom: ctx.nodeCustom(room.id) }));
    const edges = ctx.design.edges.map(edge => ({ ...edge, custom: ctx.edgeCustom(edge.id) }));
    const graph = network(nodes, edges, ctx.metrics);
    const rooms = nodes.filter(room => ['room', 'kitchen', 'bathroom', 'service'].includes(room.function));
    rooms.sort((a, b) => Number(windowCount(a) > 0) - Number(windowCount(b) > 0) || a.id - b.id);

    // Try one change before a pair. Stop after the first room with a proven through-path.
    for (const room of rooms) {
      const start = graph.spaces.get(room.id)!.exit;
      if (graph.paths.through(start)) continue;
      const { free, neighbours } = wallOptions(room, ctx);
      const known = openingDirections(room);
      const options: Option[] = [];
      for (const direction of free) {
        if (room.function === 'bathroom' && windowCount(room)) continue;
        if (!known.includes(direction)) options.push({ direction, end: graph.ends.get(direction)! });
      }
      for (const id of neighbours) {
        const other = graph.spaces.get(id)!;
        if (canPass(other.room) && ctx.canRelate(id, room.id)) options.push({ neighbour: id, end: other.entry });
      }

      // Trial links exist only during this search. The app receives operations for the winning proposal.
      function trial(proposal: Option[]) {
        const windows = proposal.filter(option => option.direction !== undefined);
        if (room.function === 'bathroom' && windows.length > 1) return;
        const arcs = proposal.map(option => graph.paths.link(start, option.end));
        const path = graph.paths.through(start);
        for (const arc of arcs.reverse()) graph.paths.unlink(arc);
        if (!path) return;
        const operations: SpatialOperation[] = [];
        const set = (key: string, value: string | number | boolean) =>
          operations.push({ op: 'set-node-custom-attribute', nodeId: room.id, key, value });
        if (windows.length) {
          const added = windows.map(option => option.direction!);
          if (room.function === 'bathroom') {
            set('hasOpenableWindow', true);
            set('windowOrientation', added[0]!);
          } else {
            // Preserve recorded bearings. Skip inconsistent records for the designer to correct.
            const recorded = bearings(room.custom.windowOrientations);
            if (recorded.length > windowCount(room)) return;
            set('openableWindows', windowCount(room) + added.length);
            set('windowOrientations', [...recorded, ...added].join(', '));
          }
        }
        for (const option of proposal) {
          if (option.neighbour !== undefined) operations.push({
            op: 'add-edge', source: room.id, target: option.neighbour, relationship: 'open',
          });
        }
        const edits = proposal.map(option => option.direction ? `window facing ${option.direction}` : `open connection to space ${option.neighbour}`);
        return { kind: 'transformation' as const, operations,
          summary: `Space ${room.id}: ${edits.join(' and ')}. This establishes a potential cross-ventilation path.` };
      }

      for (const option of options) {
        const result = trial([option]);
        if (result) return result;
      }
      for (let i = 0; i < options.length; i++) {
        for (let j = i + 1; j < options.length; j++) {
          const result = trial([options[i]!, options[j]!]);
          if (result) return result;
        }
      }
    }
    return { kind: 'transformation', operations: [],
      summary: 'No local window or shared-wall proposal found that would establish a new cross-ventilation path.' };
  },
});
