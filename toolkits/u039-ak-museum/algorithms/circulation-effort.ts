import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { circulationNetwork } from '../lib/circulation-network';
import { card } from '../lib/pattern-display';

export default defineDesignAnalysis({
  id: 'circulation-effort',
  label: '02-A Circulation',
  description: '1 = Complete Circulation Network. 2 = Repeated Connections. Both modes minimise repeats, then gallery revisits, then steps.',
  inputs: [
    { kind: 'number', label: '1 Full network / 2 Repeated connections', min: 1, max: 2, default: 1 },
  ],
  uses: { nodeFields: ['sharedCirculation'], edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    const mode = ctx.inputs[0] ?? 1;
    if (mode !== 1 && mode !== 2) return card('Choose 1 for Complete Circulation Network or 2 for Repeated Connections.');

    // Use the existing walkability, resolution and entrance checks.
    const m = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof m === 'string') return card(m);
    const chosen = circulationNetwork(m);
    if (typeof chosen === 'string') return card(chosen);

    // Every selected connection outside the repeated list is used once.
    const repeated = m.edges.filter(edge => chosen.counts.get(edge.id) === 2);
    const labels = repeated.map(({source,target}) =>
      `${Math.min(source,target)}–${Math.max(source,target)}: 2 visits`);
    const scores = `Search complete. Minimum Repeated Connections: ${chosen.repeats}. Gallery Revisits: ${chosen.revisits}. ` +
      `Tour Steps: ${chosen.steps}. Used once: ${chosen.counts.size - chosen.repeats}. `;
    // Use the shorter edge IDs if the room pairs would overflow the result panel.
    const pairs = `Repeated pairs: ${labels.join(', ') || 'none'}.`;
    const text = scores + (scores.length + pairs.length <= 300 ? pairs :
      'Used twice (edge IDs): ' + repeated.map(e => e.id).join(', '));
    const highlights = mode === 2 ? repeated.map(edge => edge.id) : [...chosen.counts.keys()];
    return { ...card(text, chosen.repeats, undefined, highlights), nodeValues: chosen.visits };
  },
});
