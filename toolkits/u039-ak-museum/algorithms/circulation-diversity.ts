import { defineDesignAnalysis } from '@student-api';
import { physicalGraph, galleryIds } from '../lib/graph';
import { circulation, circulationResult } from '../lib/circulation';

export default defineDesignAnalysis({
  id: 'circulation-diversity',
  label: '02-C Circulation Diversity',
  inputs: [],
  uses: { functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Count direct and routed relationships as one step each.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const galleries = galleryIds(ctx.design.nodes);
    if (!galleries.length) return { kind: 'analysis', text: 'Add a gallery first.' };
    const entrances = ctx.design.nodes.filter(room => room.function === 'entrance');
    if (entrances.length !== 1) return { kind: 'analysis', text: 'Use exactly one Entrance.' };
    // Only galleries contribute to the number of possible orders.
    const search = circulation(graph, galleries, entrances[0]!.id);
    return circulationResult(search, galleries.length);
  },
});
