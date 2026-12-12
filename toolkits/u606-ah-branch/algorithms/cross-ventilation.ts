import { defineDesignAnalysis } from '@student-api';
import { network, uses } from '../lib/network';
import { windowCount } from '../lib/openings';

export default defineDesignAnalysis({
  id: 'cross-ventilation',
  label: 'Cross-ventilation analysis',
  description: 'Colour indoor spaces by ventilation potential and highlight paths between differently oriented openings.',
  inputs: [], uses,
  run(ctx) {
    const graph = network(ctx.design.nodes, ctx.design.edges, ctx.metrics);
    const edgeIds = new Set<number>();
    const cross = new Set<number>();
    const edges = new Map(ctx.design.edges.map(edge => [edge.id, edge]));
    const nodeValues: Record<number, string> = {};
    let single = 0;
    let limited = 0;

    // Each path also establishes cross-ventilation potential for its intermediate rooms.
    for (const { room, exit } of graph.spaces.values()) {
      if (room.function === 'outdoor' || cross.has(room.id)) continue;
      const route = graph.paths.through(exit);
      if (!route) continue;
      cross.add(room.id);
      for (const id of route) {
        edgeIds.add(id);
        const edge = edges.get(id)!;
        for (const end of [edge.source, edge.target]) {
          if (graph.spaces.get(end)!.room.function !== 'outdoor') cross.add(end);
        }
      }
    }

    // A room off the route needs its own external opening to score as single-sided.
    for (const room of ctx.design.nodes) {
      if (room.function === 'outdoor') continue;
      if (cross.has(room.id)) nodeValues[room.id] = 'Cross-ventilation';
      else if (windowCount(room) || graph.besideOutdoor.has(room.id)) {
        nodeValues[room.id] = 'Single-sided';
        single++;
      } else {
        nodeValues[room.id] = 'Limited';
        limited++;
      }
    }
    return { kind: 'analysis', nodeValues, highlightNodes: [...cross], highlightEdges: [...edgeIds],
      text: `${cross.size} cross-ventilated, ${single} single-sided, ${limited} limited. Highlighted edges show potential routes.` };
  },
});
