import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { impact } from '../lib/results';

export default defineDesignAnalysis({
  id: 'closure-impact',
  label: '02-B1 Closure Impact',
  inputs: [],
  uses: { edgeFields: ['walkable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Validate the entrance and collect only walkable, resolved edges.
    const model = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof model === 'string') return { kind: 'analysis', text: model };
    return impact(model, 'isolation');
  },
});
