import type { SpatialNode } from '@student-api';

// One entry represents one openable external window. An unknown wall still counts as a window.
export const startingWindows = 'Default: N, E, S, W';
export const oppositePairs = [['N', 'S'], ['E', 'W']] as const;
export type Wall = typeof oppositePairs[number][number];
type WindowWall = Wall | '?';

export const windowUses = {
  functions: ['outdoor', 'bathroom'],
  nodeFields: ['windowWalls', 'openableWindows', 'windowOrientations', 'hasOpenableWindow', 'windowOrientation'],
};

function readWalls(value: unknown): WindowWall[] {
  if (typeof value !== 'string') return [];
  const names: Record<string, WindowWall> = {
    N: 'N', NORTH: 'N', E: 'E', EAST: 'E', S: 'S', SOUTH: 'S', W: 'W', WEST: 'W', '?': '?', UNKNOWN: '?',
  };
  return value.toUpperCase().split(/[\s,;/:]+/).filter(word => Object.hasOwn(names, word)).map(word => names[word]!);
}

export function windows(room: SpatialNode) {
  const fields = room.custom;
  // An edited list overrides the starting layout. A cleared list means zero windows.
  if (fields.windowWalls !== startingWindows && fields.windowWalls !== undefined) {
    const walls = readWalls(fields.windowWalls);
    return { walls, count: walls.length };
  }

  // An older room may already have a surveyed count and bearings. Preserve those choices.
  if (room.function === 'bathroom' && typeof fields.hasOpenableWindow === 'boolean') {
    const count = Number(fields.hasOpenableWindow);
    return { count, walls: readWalls(fields.windowOrientation).slice(0, count) };
  }
  if (typeof fields.openableWindows === 'number') {
    const count = Math.max(0, Math.floor(fields.openableWindows));
    return { count, walls: readWalls(fields.windowOrientations).slice(0, count) };
  }
  if (typeof fields.windowOrientations === 'string') {
    const walls = readWalls(fields.windowOrientations);
    return { walls, count: walls.length };
  }

  // Each new indoor room starts with one window on each vertical wall.
  return { walls: readWalls(startingWindows), count: 4 };
}

export function hasOppositeWindows(walls: readonly WindowWall[]) {
  return oppositePairs.some(([a, b]) => walls.includes(a) && walls.includes(b));
}
