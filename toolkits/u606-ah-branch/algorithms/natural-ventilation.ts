import { defineDesignAnalysis } from '@student-api';
import { windowCount } from '../lib/openings';

export default defineDesignAnalysis({
  id: 'natural-ventilation',
  label: 'Natural ventilation analysis',
  description: 'Colour occupied spaces by recorded direct access to an openable external window. Highlight spaces missing one.',
  inputs: [],
  uses: { functions: ['bathroom', 'room', 'kitchen', 'service', 'outdoor'], nodeFields: ['occupancy', 'openableWindows', 'hasOpenableWindow'] },
  run(ctx) {
    // Only assess indoor spaces with people recorded in Properties.
    const missing: number[] = [];
    const nodeValues: Record<number, string> = {};
    let occupied = 0;
    for (const room of ctx.design.nodes) {
      if (room.function === 'outdoor' || typeof room.custom.occupancy !== 'number' || room.custom.occupancy <= 0) continue;
      occupied++;
      const direct = windowCount(room) > 0;
      nodeValues[room.id] = direct ? 'Direct window' : 'No direct window';
      if (!direct) missing.push(room.id);
    }
    return { kind: 'analysis', nodeValues, highlightNodes: missing,
      text: occupied ? `${occupied - missing.length} occupied spaces with a direct window; ${missing.length} without (highlighted).` : 'No indoor space has a positive occupancy.' };
  },
});
