import { defineDesignAnalysis } from '@student-api';

// Show the privacy level of each room and highlight links that skip a level.
export default defineDesignAnalysis({
  id: 'privacy-gradient-map',
  label: 'Privacy gradient map',
  description: 'Shows each room’s privacy level and highlights direct connections between shared and private rooms.',
  inputs: [],
  uses: { nodeFields: ['privacy'] },
  run(ctx) {
    const levelByPrivacy: Record<string, number> = {
      shared: 1,
      'semi-private': 2,
      private: 3,
    };
    const levelByRoom = new Map<number, number>();
    const nodeValues: Record<number, number> = {};

    // Convert each room's privacy category to an ordered graph value.
    for (const room of ctx.design.nodes) {
      const privacy = room.custom.privacy;
      if (typeof privacy !== 'string') continue;
      const level = levelByPrivacy[privacy];
      if (level === undefined) continue;
      levelByRoom.set(room.id, level);
      nodeValues[room.id] = level;
    }

    // Find direct connections that skip the semi-private level.
    const conflicts = ctx.design.edges.filter((edge) => {
      const sourceLevel = levelByRoom.get(edge.source);
      const targetLevel = levelByRoom.get(edge.target);
      return sourceLevel !== undefined && targetLevel !== undefined
        && Math.abs(sourceLevel - targetLevel) > 1;
    });

    // Name a few highlighted pairs so the result can be read without inspecting every edge.
    const shownPairs = conflicts.slice(0, 4).map((edge) =>
      `#${edge.source} (${levelByRoom.get(edge.source)})-#${edge.target} (${levelByRoom.get(edge.target)})`,
    ).join(', ');
    const extraCount = conflicts.length - Math.min(conflicts.length, 4);
    const extraText = extraCount > 0 ? `, plus ${extraCount} more` : '';
    const conflictText = conflicts.length > 0 ? `${shownPairs}${extraText}` : 'none';

    // Return the room levels and highlight only the direct connections that skip a level.
    return {
      kind: 'analysis',
      text: `Privacy values on rooms: 1 shared, 2 semi-private, 3 private. Level-skipping connections: ${conflictText}. ${conflicts.length} connection(s) highlighted.`,
      nodeValues,
      highlightEdges: conflicts.map((edge) => edge.id),
    };
  },
});
