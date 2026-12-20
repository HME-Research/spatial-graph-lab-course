import { defineDesignAnalysis } from '@student-api';

export default defineDesignAnalysis({
  id: 'shared-seating',
  label: 'Shared seating check',
  description: 'Can all residents sit in the shared living rooms at the same time?',
  inputs: [],
  uses: { functions: ['bedroom', 'living-room'], nodeFields: ['beds', 'seats'] },
  run(ctx) {
    // Assume one resident per bed and count only living-room seats.
    let beds = 0;
    let seats = 0;
    const living: number[] = [];
    for (const room of ctx.design.nodes) {
      if (room.function === 'bedroom') beds += Number(room.custom.beds ?? 0);
      if (room.function === 'living-room') {
        living.push(room.id);
        seats += Number(room.custom.seats ?? 0);
      }
    }
    // Report how many residents would be left without a seat.
    const gap = Math.max(0, beds - seats);
    return {
      kind: 'analysis', value: gap,
      text: `Beds: ${beds}. Living-room seats: ${seats}. Seats missing: ${gap}.`,
      highlightNodes: gap > 0 ? living : [],
    };
  },
});
