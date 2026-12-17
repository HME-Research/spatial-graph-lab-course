import { defineDesignAnalysis } from '@student-api';
import { physicalGraph, galleryIds } from '../lib/graph';
import { encounter } from '../lib/encounter';

export default defineDesignAnalysis({
  id: 'physical-encounter',
  label: '02-A Physical Encounter',
  inputs: [],
  uses: { functions: ['gallery'] },
  run(ctx) {
    // Count direct and routed relationships as one step each.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const galleries = galleryIds(ctx.design.nodes);
    if (!galleries.length) return { kind: 'analysis', text: 'Add a gallery first.' };
    const { scores, excluded } = encounter(graph, galleries);
    // Keep unavailable scores distinct from zero.
    const rows = galleries.map(id => id + ' = ' + (scores.get(id)?.toFixed(4) ?? 'unavailable'));
    if (excluded.size) rows.push('Excluded unreachable pairs ' + [...excluded].join(', '));
    return { kind: 'analysis', text: rows.join(' | '), nodeValues: Object.fromEntries(scores) };
  },
});
