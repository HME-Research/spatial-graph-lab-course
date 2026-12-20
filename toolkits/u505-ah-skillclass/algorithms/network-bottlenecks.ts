import { defineGraphAlgorithm } from '@student-api';

/** Find rooms whose removal would split an existing circulation network. */
export default defineGraphAlgorithm({
  id: 'network-bottlenecks',
  label: 'Network bottlenecks',
  inputs: [],
  run({ graph }) {
    // Count separate groups of rooms while optionally ignoring one room.
    function countGroups(omitted?: number): number {
      const remaining = new Set(graph.nodes.filter((room) => room.id !== omitted).map((room) => room.id));
      let groups = 0;
      while (remaining.size > 0) {
        const seed = remaining.values().next().value;
        if (seed === undefined) break;
        groups += 1;
        remaining.delete(seed);
        const pending = [seed];
        for (let index = 0; index < pending.length; index += 1) {
          const current = pending[index];
          for (const edge of graph.edges) {
            const other = edge.source === current ? edge.target : edge.target === current ? edge.source : undefined;
            if (other !== undefined && remaining.delete(other)) pending.push(other);
          }
        }
      }
      return groups;
    }
    // Compare each temporary removal with the original network.
    const originalGroups = countGroups();
    const bottlenecks = graph.nodes
      .filter((room) => countGroups(room.id) > originalGroups)
      .map((room) => room.id);
    return {
      kind: 'analysis',
      value: bottlenecks.length,
      text: bottlenecks.length === 0
        ? 'No single room splits the network.'
        : 'Rooms that split the network if removed: ' + bottlenecks.join(', ') + '.',
      highlightNodes: bottlenecks,
    };
  },
});
