import type { DesignAnalysisContext, SpatialEdge, SpatialNode } from '@student-api';
import { directions, openingDirections, type Direction } from './openings';
import { Paths } from './paths';

export const uses = {
  functions: ['room', 'kitchen', 'bathroom', 'service', 'circulation', 'outdoor'],
  nodeFields: ['openableWindows', 'windowOrientations', 'hasOpenableWindow', 'windowOrientation', 'allowsAirflow', 'orientation', 'exposed'],
  edgeFields: ['airflow'],
};

// Separate entry and exit so a through-path cannot visit the same space twice.
export function network(nodes: readonly SpatialNode[], edges: readonly SpatialEdge[], metrics: DesignAnalysisContext['metrics']) {
  const paths = new Paths();
  const ends = new Map<Direction, number>();
  for (const direction of directions) {
    const end = paths.vertex();
    ends.set(direction, end);
    paths.link(end, paths.sink);
  }
  const spaces = new Map(nodes.map(room => {
    const entry = paths.vertex();
    const exit = paths.vertex();
    paths.link(entry, exit);
    for (const direction of openingDirections(room)) paths.link(exit, ends.get(direction)!);
    return [room.id, { room, entry, exit }];
  }));

  // Outdoor nodes can end a route, but cannot shortcut between indoor rooms.
  const besideOutdoor = new Set<number>();
  for (const edge of edges) {
    const a = spaces.get(edge.source)!;
    const b = spaces.get(edge.target)!;
    const setting = edge.custom.airflow;
    if (setting === 'Blocked' || (setting !== 'Passes air' && edge.relationship !== 'open')) continue;
    if (metrics.value('resolution-status', edge.id) === 'unresolved') continue;
    if (!canPass(a.room) || !canPass(b.room)) continue;
    for (const [from, to] of [[a, b], [b, a]] as const) {
      if (from.room.function === 'outdoor') continue;
      paths.link(from.exit, to.entry, edge.id);
      if (to.room.function === 'outdoor') besideOutdoor.add(from.room.id);
    }
  }
  return { paths, spaces, ends, besideOutdoor };
}

// A blocked circulation space or sheltered outdoor space cannot carry the route.
export function canPass(room: SpatialNode) {
  if (room.function === 'circulation') return room.custom.allowsAirflow === true;
  if (room.function === 'outdoor') return room.custom.exposed === true;
  return true;
}
