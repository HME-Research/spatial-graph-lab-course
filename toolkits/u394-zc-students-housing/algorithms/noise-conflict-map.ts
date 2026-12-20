import { defineDesignAnalysis } from '@student-api';

// Compare the noise levels of rooms joined by a relationship.
export default defineDesignAnalysis({
  id: 'noise-conflict-map',
  label: 'Noise conflict map',
  description: 'Highlights room connections with the greatest difference in typical noise rating.',
  inputs: [],
  uses: {
    functions: ['entrance', 'corridor', 'circulation', 'bedroom', 'shared-kitchen', 'shared-lounge', 'living', 'kitchen', 'study-roon', 'bathroom', 'stair'],
    nodeFields: ['noiseLevel'],
  },
  run(ctx) {
    // Read each room's numeric rating, including its Function default.
    const noiseByRoom = new Map<number, number>();
    const nodeValues: Record<number, number> = {};
    const roomById = new Map(ctx.design.nodes.map((room) => [room.id, room]));
    const functionLabels = new Map(ctx.functions.map((fn) => [fn.id, fn.label]));
    for (const room of ctx.design.nodes) {
      const rating = room.custom.noiseLevel;
      if (typeof rating === 'number' && rating >= 1 && rating <= 5) {
        noiseByRoom.set(room.id, rating);
        nodeValues[room.id] = rating;
      }
    }

    // Score each connection by the difference between its room ratings.
    const conflicts: { edgeId: number; source: number; target: number; score: number }[] = [];
    for (const edge of ctx.design.edges) {
      const sourceScore = noiseByRoom.get(edge.source);
      const targetScore = noiseByRoom.get(edge.target);
      if (sourceScore === undefined || targetScore === undefined) continue;

      const score = Math.abs(sourceScore - targetScore);
      if (score === 0) continue;
      conflicts.push({ edgeId: edge.id, source: edge.source, target: edge.target, score });
    }

    // Find every connection with the largest rating difference.
    const highestScore = conflicts.reduce((highest, pair) => Math.max(highest, pair.score), 0);
    const highestPairs = conflicts.filter((pair) => pair.score === highestScore);
    const highestEdges = highestPairs.map((pair) => pair.edgeId);

    // Explain the result and highlight the highest-conflict connections.
    if (highestScore === 0) {
      return {
        kind: 'analysis',
        text: 'Noise ratings are shown on the rooms; connected rooms have the same rating.',
        nodeValues,
      };
    }

    // Name up to three highest-difference pairs in the short result text.
    const shownPairs = highestPairs.slice(0, 3).map((pair) => {
      const source = roomById.get(pair.source)!;
      const target = roomById.get(pair.target)!;
      const sourceLabel = functionLabels.get(source.function) ?? 'Room';
      const targetLabel = functionLabels.get(target.function) ?? 'Room';
      return `${sourceLabel} #${pair.source} - ${targetLabel} #${pair.target}`;
    }).join(', ');
    const morePairs = highestPairs.length - Math.min(highestPairs.length, 3);
    const pairSummary = morePairs > 0 ? `${shownPairs}, and ${morePairs} more` : shownPairs;
    return {
      kind: 'analysis',
      text: `Noise ratings are shown on rooms. Largest difference ${highestScore} on ${pairSummary}; ${highestPairs.length} connection(s) highlighted.`,
      highlightEdges: highestEdges,
      nodeValues,
    };
  },
});
