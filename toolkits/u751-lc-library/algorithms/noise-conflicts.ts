import { defineDesignAnalysis } from '@student-api';

export default defineDesignAnalysis({
  id: 'noise-conflicts',
  label: 'Quiet–Active Conflict Check',
  description: 'Finds relationships that connect a quiet room to an active room.',
  inputs: [],
  uses: { nodeFields: ['activity_noise'] },

  run({ design }) {
    // Look up each room's Activity Noise rating by its ID.
    const noiseByRoom = new Map(
      design.nodes.map(room => [room.id, room.custom.activity_noise] as const),
    );

    const conflictingEdges: number[] = [];
    const conflictingRooms = new Set<number>();

    // Check each relationship once, skipping any with a missing rating.
    for (const { id, source, target } of design.edges) {
      const sourceNoise = noiseByRoom.get(source);
      const targetNoise = noiseByRoom.get(target);
      if (typeof sourceNoise !== 'number' || typeof targetNoise !== 'number') continue;

      // Count a quiet and active pair in either source/target order.
      if ((sourceNoise === 1 && targetNoise === 3) ||
          (sourceNoise === 3 && targetNoise === 1)) {
        conflictingEdges.push(id);
        conflictingRooms.add(source);
        conflictingRooms.add(target);
      }
    }

    // Report the total and highlight each affected room once.
    const count = conflictingEdges.length;
    return {
      kind: 'analysis',
      value: count,
      text: count === 0
        ? 'No quiet–active connections found.'
        : `${count} quiet–active ${count === 1 ? 'connection' : 'connections'} across ${conflictingRooms.size} rooms.`,
      highlightEdges: conflictingEdges,
      highlightNodes: [...conflictingRooms],
    };
  },
});
