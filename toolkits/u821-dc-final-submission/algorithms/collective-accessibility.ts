import { defineDesignAnalysis } from '@student-api';
import { collectiveAccess } from '../lib/collective-access';

export default defineDesignAnalysis({
  id: 'collective-accessibility',
  label: 'Collective Accessibility (%)',
  description: 'Measures access to a shared living room without crossing private rooms. Reports BFS steps and estimated centre-to-centre metres along the shortest equal-depth route.',
  uses: {
    functions: ['bedroom', 'living-room'],
    nodeFields: ['collectiveAccess', 'privacy'],
  },
  inputs: [{ kind: 'number', label: 'Maximum steps to living room', min: 1, max: 10, default: 2 }],
  run({ design, inputs, touches, metrics }) {
    const limit = inputs[0]!;
    if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
      return { kind: 'analysis', text: 'Choose a whole number of steps from 1 to 10.' };
    }
    const result = collectiveAccess(design.nodes, design.edges.filter(edge =>
      touches(edge.source, edge.target) && metrics.value('resolution-status', edge.id) !== 'unresolved'), limit);
    const { bedrooms, living, distances, nextRoom, covered, unreachable, gap, percentage, travelMetres, distanceGap } = result;
    if (!bedrooms.length) return { kind: 'analysis', text: 'No bedrooms to assess.' };
    if (!living.length) return { kind: 'analysis', text: 'No communal living room with Collective Access enabled.' };
    const highlightedNodes = new Set<number>(bedrooms.filter(room => distances[room.id] === null).map(room => room.id));
    const highlightedEdges = new Set<number>();
    const longest = Math.max(0, ...Object.values(travelMetres).filter((value): value is number => value !== null));
    for (const room of bedrooms) {
      if (travelMetres[room.id] !== longest) continue;
      let current = room.id;
      highlightedNodes.add(current);
      while (nextRoom.has(current)) {
        const next = nextRoom.get(current)!;
        highlightedEdges.add(next.edge);
        highlightedNodes.add(next.node);
        current = next.node;
      }
    }

    // Give every room a plain-language legend category, including the destination.
    const destinations = new Set(living.map(room => room.id));
    const nodeValues: Record<number, string> = {};
    for (const room of design.nodes) {
      const steps = distances[room.id];
      if (room.function === 'bedroom') {
        nodeValues[room.id] = steps == null
          ? 'Bedroom: no permitted route'
          : `Bedroom: ${steps} ${steps === 1 ? 'step' : 'steps'}, ${travelMetres[room.id]!.toFixed(1)} m - ${steps <= limit ? 'within target' : 'over target'}`;
      } else if (destinations.has(room.id)) {
        nodeValues[room.id] = 'Living room: destination (0 steps)';
      } else if (highlightedNodes.has(room.id)) {
        nodeValues[room.id] = 'Shared space: on longest route';
      } else {
        nodeValues[room.id] = 'Other space: not scored';
      }
    }
    // Percentage checks the target; depth gap measures inequality even at 100% coverage.
    const details = bedrooms.map(room => distances[room.id] == null ? `#${room.id}: no route` :
      `#${room.id}: ${distances[room.id]}st/${travelMetres[room.id]!.toFixed(1)}m`).join(', ');
    return {
      kind: 'analysis',
      value: percentage,
      text: `${covered}/${bedrooms.length} within ${limit} steps (${percentage}%). Depth gap: ${gap}; distance gap: ${distanceGap.toFixed(1)} m; unreachable: ${unreachable}. ${details}.`.slice(0, 300),
      nodeValues,
      highlightNodes: [...highlightedNodes],
      highlightEdges: [...highlightedEdges],
    };
  },
});
