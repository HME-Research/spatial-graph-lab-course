import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { multi } from '../lib/partitions';
import { card } from '../lib/pattern-display';
import { removeConnection } from '../lib/graph';
import { criticality } from '../lib/criticality';
import { tour } from '../lib/tours';

export default defineDesignAnalysis({
  id: 'connection-criticality',
  label: '02-D1 Connection Criticality',
  inputs: [],
  uses: { edgeFields: ['walkable', 'sealable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Evaluate only resolved walkable edges on a separate graph.
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const data = criticality(m, { multi, tour, removeConnection });
    const warning = data.tourIncomplete ? ' · Tour search incomplete' : '';
    if (!data.complete) return card('Partition limit reached. Largest loss unavailable.' + warning);
    if (data.loss === null) return card('N/A. No physical connections.');
    const edge = data.worst;
    const info = edge ? 'Edge ' + edge.id + ' (' + edge.source + '–' + edge.target + ') · Patterns: ' +
      data.baseline.counts.total + ' → ' + edge.modified.counts.total + ' · Newly unreachable: ' +
      (edge.immediatelyLost.join(', ') || 'none') : 'No loss · Baseline: ' + data.baseline.counts.total;
    return card('Largest loss · Removals reducing: ' + data.reduce + ' · Improving: ' + data.improve +
      warning + '\u2028' + info, data.loss, undefined, edge ? [edge.id] : []);
  },
});
