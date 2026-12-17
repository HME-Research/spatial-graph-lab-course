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

    // Reserve the single highlight colour for repeats and label each pair by room ID.
    const repeated = m.edges.filter(edge => (chosen.counts.get(edge.id) ?? 0) > 1);
    const labels = repeated.map(({ id, source, target }) =>
      `${Math.min(source, target)}–${Math.max(source, target)}: ${chosen.counts.get(id)} visits`);
    const text = `Repeated Connections: ${chosen.repeats}. Tour Steps: ${chosen.steps}. Gallery Revisits: ${chosen.revisits}. ` +
      `Repeated pairs: ${labels.join(', ') || 'none'}. Route: ${chosen.route.join('→')}`;
    return { ...card(text, chosen.repeats, undefined, repeated.map(edge => edge.id)), nodeValues: visits };
  },
});
