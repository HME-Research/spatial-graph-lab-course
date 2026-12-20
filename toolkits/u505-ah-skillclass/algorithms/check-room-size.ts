import { defineDesignAnalysis } from '@student-api';

/** Find rooms whose ROOM SIZE label is missing or out of date. */
export default defineDesignAnalysis({
  id: 'check-room-size',
  label: 'Check room size labels',
  description: 'Highlights rooms whose recorded size differs from their nominal grid dimensions.',
  inputs: [],
  uses: { nodeFields: ['room_size'] },
  run(ctx) {
    const flagged: number[] = [];
    for (const room of ctx.design.nodes) {
      // Calculate the expected label using the same 3 m grid.
      const width = room.size[0] * 3;
      const length = room.size[1] * 3;
      const expected = width + ' x ' + length + ' m (' + width * length + ' m2)';
      // Flag missing or outdated labels.
      if (room.custom.room_size !== expected) flagged.push(room.id);
    }
    return {
      kind: 'analysis',
      value: flagged.length,
      text: flagged.length + ' room(s) have missing or outdated size labels.',
      highlightNodes: flagged,
    };
  },
});
