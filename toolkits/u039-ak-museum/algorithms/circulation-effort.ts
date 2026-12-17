import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { shortestCirculation } from '../lib/tours';
import { card } from '../lib/pattern-display';

export default defineDesignAnalysis({
  id: 'circulation-effort',
  label: '02-A Circulation',
  inputs: [],
  uses: { edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Count repeats on the same shortest tour used by Connection Optimisation.
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const chosen = shortestCirculation(m);
    if (typeof chosen === 'string') return card(chosen);

    // Colour galleries by all arrivals, including the first.
    const visits: Record<number, number> = {};
    for (const id of m.galleries) visits[id] = 0;
    for (const id of chosen.route) {
      if (visits[id] !== undefined) visits[id]++;
    }

    // The app has one edge highlight style. List the exceptions to single use.
    const repeated = [...chosen.counts].filter(([, n]) => n > 1).map(([id,n]) => id + '×' + n);
    const text = `Repeated Connections: ${chosen.repeats}. Tour Steps: ${chosen.steps}. Gallery Revisits: ${chosen.revisits}. ` +
      `Repeated edges (ID×uses): ${repeated.join(', ') || 'none'}. Route: ${chosen.route.join('→')}`;
    return { ...card(text, chosen.repeats, undefined, [...chosen.counts.keys()]), nodeValues: visits };
  },
});
