import { defineDesignAnalysis } from '@student-api';

/** Colour every room by the privacy score supplied by its Function or room value. */
export default defineDesignAnalysis({
  id: 'privacy-levels',
  label: 'Privacy levels',
  description: 'Shows each room by its privacy level from public to private.',
  inputs: [],
  uses: { nodeFields: ['privacyLevel'] },
  run(ctx) {
    // Store each room's score so the analysis can colour the whole design.
    const levels: Record<number, number> = {};
    for (const room of ctx.design.nodes) {
      // Skip rooms with no usable score.
      const level = room.custom.privacyLevel;
      if (typeof level === 'number') levels[room.id] = level;
    }

    // Explain when the design has no room with a valid score.
    const count = Object.keys(levels).length;
    const text = count === 0 ? 'No rooms have a privacy level yet.' : `${count} room(s) coloured by privacy level 1–5.`;
    return { kind: 'analysis', value: count, text, highlightNodes: Object.keys(levels).map(Number), nodeValues: levels };
  },
});
