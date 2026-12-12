import type { SpatialNode } from '@student-api';

export const directions = ['N', 'E', 'S', 'W'] as const;
export type Direction = typeof directions[number];

// Read each distinct bearing once, in the order entered in Properties.
export function bearings(value: unknown): Direction[] {
  if (typeof value !== 'string') return [];
  const names: Record<string, Direction> = { N: 'N', NORTH: 'N', E: 'E', EAST: 'E', S: 'S', SOUTH: 'S', W: 'W', WEST: 'W' };
  const found = new Set<Direction>();
  for (const word of value.toUpperCase().split(/[\s,;/]+/)) {
    if (Object.hasOwn(names, word)) found.add(names[word]!);
  }
  return [...found];
}

// A bathroom records one window. Other window-bearing spaces record a count.
export function windowCount(room: SpatialNode) {
  if (room.function === 'bathroom') return room.custom.hasOpenableWindow === true ? 1 : 0;
  if (!['room', 'kitchen', 'service'].includes(room.function)) return 0;
  const count = room.custom.openableWindows;
  return typeof count === 'number' ? Math.max(0, Math.floor(count)) : 0;
}

// A window needs a known bearing to act as an endpoint in a cross-ventilation path.
export function openingDirections(room: SpatialNode) {
  if (room.function === 'outdoor') return room.custom.exposed === true ? bearings(room.custom.orientation) : [];
  const bearing = room.function === 'bathroom' ? room.custom.windowOrientation : room.custom.windowOrientations;
  return bearings(bearing).slice(0, windowCount(room));
}
