import { defineDesignAnalysis } from '@student-api';
import { hasOppositeWindows, windows, windowUses } from '../lib/openings';

export default defineDesignAnalysis({
  id: 'cross-ventilation',
  label: 'Cross-ventilation analysis',
  description: 'Highlight rooms that have openable windows on both north and south walls or both east and west walls.',
  inputs: [],
  uses: windowUses,
  run(ctx) {
    const cross: number[] = [];
    const nodeValues: Record<number, string> = {};

    // Compare only windows belonging to this room.
    for (const room of ctx.design.nodes) {
      if (room.function === 'outdoor') continue;
      const { walls, count } = windows(room);
      if (hasOppositeWindows(walls)) {
        cross.push(room.id);
        nodeValues[room.id] = 'Cross-ventilation';
      } else {
        nodeValues[room.id] = count > 0 ? 'Natural ventilation only' : 'No openable window';
      }
    }
    return { kind: 'analysis', nodeValues, highlightNodes: cross,
      text: `${cross.length} rooms with openable windows on opposite walls in the same room.` };
  },
});
