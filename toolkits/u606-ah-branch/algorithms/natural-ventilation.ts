import { defineDesignAnalysis } from '@student-api';
import { windows, windowUses } from '../lib/openings';

export default defineDesignAnalysis({
  id: 'natural-ventilation',
  label: 'Natural ventilation analysis',
  description: 'Check each indoor room for at least one recorded openable external window.',
  inputs: [],
  uses: windowUses,
  run(ctx) {
    const missing: number[] = [];
    const nodeValues: Record<number, string> = {};
    let present = 0;

    // Assess each indoor space, including rooms with zero recorded occupants.
    for (const room of ctx.design.nodes) {
      if (room.function === 'outdoor') continue;
      if (windows(room).count >= 1) {
        present++;
        nodeValues[room.id] = 'Natural ventilation present';
      } else {
        missing.push(room.id);
        nodeValues[room.id] = 'No openable window';
      }
    }
    return { kind: 'analysis', nodeValues, highlightNodes: missing,
      text: `${present} rooms with natural ventilation potential, ${missing.length} without an openable window.` };
  },
});
