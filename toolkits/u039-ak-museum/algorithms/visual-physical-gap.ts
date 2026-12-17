import { defineDesignAnalysis } from '@student-api';
import { physicalGraph } from '../lib/graph';
import { discovery, shortList, visualText } from '../lib/visual';

export default defineDesignAnalysis({
  id: 'visual-physical-gap',
  label: '02-B2 Visual–Physical Gap',
  inputs: [],
  uses: { edgeFields: ['walkable'], nodeFields: ['visibleSpaces'] },
  run(ctx) {
    // Gap applies to all directed views, including views between common spaces.
    const graph = physicalGraph(ctx.design, id => ctx.metrics.value('resolution-status', id));
    const { gaps, unreachable, invalid } = discovery(graph, [], ctx.design.nodes);
    const missing = 'Unreachable pairs: ' + unreachable.length;
    if (!gaps.length) {
      return { kind: 'analysis', text: visualText(['No reachable visual pairs', missing], invalid) };
    }

    // Each reachable pair contributes once, including direct views with zero gap.
    const mean = gaps.reduce((sum, pair) => sum + pair.gap, 0) / gaps.length;
    const max = gaps.reduce((largest, pair) => Math.max(largest, pair.gap), 0);
    const ties = gaps.filter(pair => pair.gap === max);
    const pairs = ties.map(pair => pair.source + '→' + pair.target);

    // The graph can highlight endpoints but cannot colour directed visual pairs.
    const endpoints = new Set(ties.flatMap(pair => [pair.source, pair.target]));
    const rows = ['Mean gap', 'Max gap: ' + max + ' (' + shortList(pairs, 165) + ')', missing];
    return {
      kind: 'analysis',
      value: Number(mean.toFixed(2)),
      text: visualText(rows, invalid),
      highlightNodes: [...endpoints],
    };
  },
});
