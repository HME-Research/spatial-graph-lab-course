import { defineDesignAnalysis } from '@student-api';
import { physicalGraph, galleryIds } from '../lib/graph';
import { discovery } from '../lib/visual';

export default defineDesignAnalysis({
  id: 'visual-discovery',
  label: '02-B Visual Discovery',
  inputs: [],
  uses: { functions: ['gallery'], nodeFields: ['visibleSpaces'] },
  run(ctx) {
    // Count direct and routed relationships as one step each.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const { exposure, gaps, unreachable, invalid } = discovery(graph, galleryIds(ctx.design.nodes), ctx.design.nodes);
    // Show incoming counts in colour and directed gaps in the result text.
    const rows = ['Exposure ' + [...exposure].map(([id, n]) => id + ' = ' + n).join(', ')];
    if (invalid.length) rows.push('Invalid ' + invalid.join(', '));
    if (unreachable.length) rows.push('Unreachable ' + unreachable.join(', '));
    rows.push(...gaps);
    if (!gaps.length && !unreachable.length) rows.push('No valid views');
    return { kind: 'analysis', text: rows.join(' | '), nodeValues: Object.fromEntries(exposure) };
  },
});
