import { defineGraphAlgorithm } from '@student-api';

// Find rooms and connections that hold parts of the circulation network together.
export default defineGraphAlgorithm({
  id: 'circulation-bottleneck-map',
  label: 'Circulation bottleneck map',
  description: 'Shows how many room pairs lose a route when a room is removed and highlights single-connection bottlenecks.',
  inputs: [],
  run({ graph }) {
    // Count connected room pairs after optionally removing one room or connection.
    const componentSizes = (removedNode?: number, removedEdge?: number): number[] => {
      const adjacency = new Map<number, number[]>();
      for (const node of graph.nodes) {
        if (node.id !== removedNode) adjacency.set(node.id, []);
      }
      for (const edge of graph.edges) {
        if (edge.id === removedEdge || edge.source === removedNode || edge.target === removedNode) continue;
        adjacency.get(edge.source)?.push(edge.target);
        adjacency.get(edge.target)?.push(edge.source);
      }

      // Find each connected group of rooms.
      const seen = new Set<number>();
      const sizes: number[] = [];
      for (const start of adjacency.keys()) {
        if (seen.has(start)) continue;
        const queue = [start];
        let head = 0;
        seen.add(start);
        while (head < queue.length) {
          const room = queue[head]!;
          for (const neighbour of adjacency.get(room) ?? []) {
            if (seen.has(neighbour)) continue;
            seen.add(neighbour);
            queue.push(neighbour);
          }
          head += 1;
        }
        sizes.push(queue.length);
      }
      return sizes;
    };

    // Count all pairs that can currently reach each other.
    const pairCount = (sizes: number[]) => sizes.reduce((total, size) => total + (size * (size - 1)) / 2, 0);
    const originalSizes = componentSizes();
    const originalPairCount = pairCount(originalSizes);
    // Record which original connected group contains each room.
    const originalAdjacency = new Map<number, number[]>();
    for (const node of graph.nodes) originalAdjacency.set(node.id, []);
    for (const edge of graph.edges) {
      originalAdjacency.get(edge.source)?.push(edge.target);
      originalAdjacency.get(edge.target)?.push(edge.source);
    }
    const roomGroupSize = new Map<number, number>();
    const visited = new Set<number>();
    for (const start of originalAdjacency.keys()) {
      if (visited.has(start)) continue;
      const queue = [start];
      visited.add(start);
      for (let head = 0; head < queue.length; head += 1) {
        for (const neighbour of originalAdjacency.get(queue[head]!) ?? []) {
          if (visited.has(neighbour)) continue;
          visited.add(neighbour);
          queue.push(neighbour);
        }
      }
      for (const room of queue) roomGroupSize.set(room, queue.length);
    }

    // Score each room by how many remaining room pairs it separates.
    const nodeValues: Record<number, number> = {};
    const criticalRooms: { id: number; lostPairs: number }[] = [];
    for (const node of graph.nodes) {
      const groupSize = roomGroupSize.get(node.id) ?? 1;
      const pairsBeforeRemoval = originalPairCount - (groupSize - 1);
      const lostPairs = Math.max(0, pairsBeforeRemoval - pairCount(componentSizes(node.id)));
      nodeValues[node.id] = lostPairs;
      if (lostPairs > 0) criticalRooms.push({ id: node.id, lostPairs });
    }

    // Find connections whose removal separates rooms that currently have a route.
    const bottleneckEdges = graph.edges.filter((edge) => pairCount(componentSizes(undefined, edge.id)) < originalPairCount);
    const rankedRooms = [...criticalRooms].sort((a, b) => b.lostPairs - a.lostPairs || a.id - b.id);
    const roomSummary = rankedRooms.slice(0, 3).map((room) => `#${room.id} (${room.lostPairs})`).join(', ');
    const moreRooms = rankedRooms.length - Math.min(rankedRooms.length, 3);
    const roomDetails = moreRooms > 0 ? `${roomSummary}, +${moreRooms} more` : roomSummary;

    // Explain the result and map critical rooms and connection bottlenecks.
    const text = criticalRooms.length === 0 && bottleneckEdges.length === 0
      ? 'No single room or connection disconnects other rooms.'
      : `${criticalRooms.length} critical room(s)${criticalRooms.length > 0 ? `: ${roomDetails}` : ''}; ${bottleneckEdges.length} single-connection bottleneck(s). Room values show separated pairs.`;

    return {
      kind: 'analysis',
      text,
      highlightNodes: criticalRooms.map((room) => room.id),
      highlightEdges: bottleneckEdges.map((edge) => edge.id),
      nodeValues,
    };
  },
});
