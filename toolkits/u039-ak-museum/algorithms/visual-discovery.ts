import { defineDesignAnalysis } from '@student-api';
import { physicalGraph, galleryIds } from '../lib/graph';
import { discovery, shortList, visualText } from '../lib/visual';

export default defineDesignAnalysis({
  id: 'visual-discovery',
  label: '02-B1 Visual Exposure',
  inputs: [],
  uses: { functions: ['gallery'], nodeFields: ['visibleSpaces'] },
  run(ctx) {
    // Count direct and routed relationships as one step each.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const { exposure, invalid } = discovery(graph, galleryIds(ctx.design.nodes), ctx.design.nodes);
    if (!exposure.size) return { kind: 'analysis', text: visualText(['Add a gallery first.'], invalid) };

    // Include galleries with zero incoming views in the mean.
    const values = [...exposure.values()];
    const mean = values.reduce((sum, count) => sum + count, 0) / values.length;
    const extreme = (label: string, count: number) => {
      const ids = [...exposure].filter(([, n]) => n === count).map(([id]) => String(id));
      const rooms = ids.length === 1 ? 'Gallery ' : 'Galleries ';
      return label + ': ' + count + ' (' + rooms + shortList(ids, 80) + ')';
    };

    // Keep every gallery's incoming count on the graph, even for long ties.
    const rows = ['Mean', extreme('Max', Math.max(...values)), extreme('Min', Math.min(...values))];
    return {
      kind: 'analysis',
      value: Number(mean.toFixed(2)),
      text: visualText(rows, invalid),
      nodeValues: Object.fromEntries(exposure),
    };
  },
});
