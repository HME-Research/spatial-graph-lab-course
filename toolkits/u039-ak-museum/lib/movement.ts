import type { DesignAnalysisContext, SpatialAlgorithmContext } from '@student-api';
import { publicRoom } from './graph';

type Context = DesignAnalysisContext | SpatialAlgorithmContext;

type Door = { source: number, target: number };

// Reserve even blocked or unresolved relationships because the app forbids duplicates.
export function candidates(ctx: Context) {
  const rooms = ctx.design.nodes.filter(room => {
    const fields = 'nodeCustom' in ctx ? ctx.nodeCustom(room.id) : room.custom;
    return publicRoom(room, fields);
  });
  const taken = new Set(ctx.design.edges.map(({ source, target }) =>
    Math.min(source, target) + '-' + Math.max(source, target)));

  // Require a shared wall with overlapping storeys. Exclude floor-only contact.
  const doors: Door[] = [];
  for (const a of rooms) {
    for (const b of rooms) {
      const source = a.id, target = b.id;
      if (source >= target || taken.has(source + '-' + target)) continue;
      if (a.position[2] >= b.position[2] + b.size[2] ||
          b.position[2] >= a.position[2] + a.size[2]) continue;
      if (!ctx.touches(source, target)) continue;
      if ('canRelate' in ctx && !ctx.canRelate(source, target)) continue;
      doors.push({ source, target });
    }
  }
  return doors.sort((a,b) => a.source - b.source || a.target - b.target);
}
