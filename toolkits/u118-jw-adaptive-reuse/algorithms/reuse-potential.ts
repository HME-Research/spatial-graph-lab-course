import { defineDesignAnalysis } from '@student-api';
import { evaluate } from '../lib/reuse';

export default defineDesignAnalysis({
  id: 'reuse-potential',
  label: '02 Reuse potential',
  description: 'Colours show m2 available per surveyed workroom after retention. The number is their sum. Highlights identify the selected rooms. The comparison looks for a bedroom and a living room of at least 18 m2 each.',
  inputs: [],
  uses: {
    functions: ['entrance', 'office', 'meeting', 'studio', 'kitchen', 'bathroom', 'living', 'bedroom', 'stair'],
    nodeFields: ['useRate', 'retainArea', 'allowMezzanine', 'proposedUse'],
  },
  run(ctx) {
    // Separate the floor area available now from any future upper-level addition.
    const study = evaluate(ctx);
    return {
      kind: 'analysis', value: study.total, nodeValues: study.release, highlightNodes: study.ids,
      text: ('Releasable floor: ' + study.total + ' m2. ' + study.summary).slice(0, 300),
    };
  },
});
