import { defineDesignAnalysis } from '@student-api';

/** Highlight connected room pairs whose privacy scores change abruptly. */
export default defineDesignAnalysis({
  id: 'abrupt-privacy-transitions',
  label: 'Abrupt privacy transitions',
  description: 'Highlights relationships between rooms whose privacy levels differ by 2 or more.',
  inputs: [],
  uses: { nodeFields: ['privacyLevel'] },
  run(ctx) {
    // Find rooms with a usable privacy score.
    const levels: Record<number, number> = {};
    for (const room of ctx.design.nodes) {
      // Skip rooms with no usable score.
      const level = room.custom.privacyLevel;
      if (typeof level === 'number') levels[room.id] = level;
    }

    // Keep relationships whose endpoint scores differ by at least two levels.
    const abruptEdges: number[] = [];
    const abruptNodes = new Set<number>();
    for (const edge of ctx.design.edges) {
      // Ignore relationships with a missing endpoint score.
      const sourceLevel = levels[edge.source];
      const targetLevel = levels[edge.target];
      if (typeof sourceLevel !== 'number' || typeof targetLevel !== 'number') continue;
      // Mark the relationship and both rooms when the change is abrupt.
      if (Math.abs(sourceLevel - targetLevel) >= 2) {
        abruptEdges.push(edge.id);
        abruptNodes.add(edge.source);
        abruptNodes.add(edge.target);
      }
    }

    // Report clearly when no abrupt transitions are present.
    const count = abruptEdges.length;
    const text = count === 0 ? 'No connected rooms differ by 2 or more privacy levels.' : `${count} connected pair(s) differ by 2 or more privacy levels.`;
    return { kind: 'analysis', value: count, text, highlightNodes: Array.from(abruptNodes), highlightEdges: abruptEdges };
  },
});
