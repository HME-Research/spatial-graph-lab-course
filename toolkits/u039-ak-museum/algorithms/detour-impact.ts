import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { impact } from '../lib/results';

export default defineDesignAnalysis({
  id: 'detour-impact',
  label: '02-B2 Detour Impact',
  inputs: [],
  uses: { edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Validate the entrance and collect only walkable, resolved edges.
    const model = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof model === 'string') return { kind: 'analysis', text: model };
    return impact(model, 'detour');
  },
});
