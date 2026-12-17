import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { tour } from '../lib/tours';
import { circulation } from '../lib/circulation';
import { space } from '../lib/space';
import { card } from '../lib/pattern-display';

export default defineDesignAnalysis({
  id: 'circulation-effort',
  label: '02-A Circulation',
  inputs: [],
  uses: { edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const area = space(ctx).text;
    if (m.unreachable.length) return card('Unreachable galleries. No return tour. 0 valid sequences. ' + area);

    // Optimise each cost independently. Only the shortest route is drawn.
    const shortest = tour(m, 'steps');
    const fewest = tour(m, 'revisits');
    const sequences = circulation(m.graph, m.galleries, m.entrance).count;
    const revisits = typeof fewest === 'string' ? 'incomplete' : fewest.revisits;
    const text = `Min revisits ${revisits}. Revisit-free sequences ${sequences ?? 'incomplete'}. ${area}`;
    if (typeof shortest === 'string') return card(shortest + ' ' + text);

    // Repeated traversals appear in the ordered route.
    const edges = new Set<number>();
    for (const [i, a] of shortest.route.slice(0, -1).entries()) {
      const b = shortest.route[i + 1];
      const edge = m.edges.find(e => (e.source === a && e.target === b) || (e.target === a && e.source === b));
      if (edge) edges.add(edge.id);
    }
    return card(`Min steps ${shortest.steps}. ${text} Shortest route: ${shortest.route.join('→')}`,
      shortest.steps, undefined, [...edges]);
  },
});
