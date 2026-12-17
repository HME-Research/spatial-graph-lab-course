import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { multi } from '../lib/partitions';
import { card } from '../lib/pattern-display';
import { percent } from '../lib/pattern-display';

export default defineDesignAnalysis({
  id: 'multi-exhibition',
  label: '02-C3 Multi-Exhibition Potential',
  inputs: [],
  uses: { edgeFields: ['walkable', 'sealable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Evaluate only resolved walkable edges on a separate graph.
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const data = multi(m);
    const counts = data.rows.map(r => r.k + ': ' + (r.complete
      ? r.count + ' (' + percent(r.ratio) + ')' : 'incomplete'));
    if (data.total === null) return card('Search limit. Total unavailable · ' + counts.join(' · '));
    const example = data.rows.map(r => r.complete ? r.example : undefined).reverse().find(Boolean);
    return card('Valid patterns for 2–4 exhibitions · ' + counts.join(' · ') +
      ' · Largest feasible tested: ' + (example?.groups.length ?? 'none'), data.total, example);
  },
});
