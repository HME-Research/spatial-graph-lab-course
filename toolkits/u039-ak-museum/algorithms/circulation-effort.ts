import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { tour } from '../lib/tours';
import { card } from '../lib/pattern-display';

export default defineDesignAnalysis({
  id: 'circulation-effort',
  label: '02-A Circulation',
  inputs: [],
  uses: { edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Use the same revisit-first search as Connection Optimisation. Steps break ties.
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const chosen = tour(m, 'revisits');
    if (typeof chosen === 'string') return card(chosen);

    // Count every arrival in a gallery, including the first visit.
    const visits: Record<number, number> = {};
    for (const id of m.galleries) visits[id] = 0;
    for (const id of chosen.route) {
      if (visits[id] !== undefined) visits[id]++;
    }
    const repeated = m.galleries.filter(id => visits[id]! > 1);

    // Highlight each used connection once and show the full walking order in text.
    const edges = new Set<number>();
    for (const [i, a] of chosen.route.slice(0, -1).entries()) {
      const b = chosen.route[i + 1];
      const edge = m.edges.find(e => (e.source === a && e.target === b) || (e.target === a && e.source === b));
      if (edge) edges.add(edge.id);
    }
    const text = `Minimum revisits: ${chosen.revisits}. Steps: ${chosen.steps}. ` +
      `Revisited galleries: ${repeated.join(', ') || 'none'}. Route: ${chosen.route.join('→')}`;
    return { ...card(text, chosen.revisits, undefined, [...edges]), nodeValues: visits };
  },
});
