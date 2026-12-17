import { defineDesignAnalysis } from '@student-api';
import { museum } from '../lib/graph';
import { exhibitions } from '../lib/results';

export default defineDesignAnalysis({
  id: 'partition-diversity',
  label: '02-C1 Partition Diversity',
  inputs: [],
  uses: { edgeFields: ['walkable', 'sealable'], functions: ['gallery', 'entrance'] },
  run(ctx) {
    // Validate the entrance and collect only walkable, resolved edges.
    const model = museum(ctx.design, id => ctx.metrics.value('resolution-status', id));
    if (typeof model === 'string') return { kind: 'analysis', text: model };
    return exhibitions(model, 'diversity');
  },
});
