import { defineSpatialAlgorithm } from '@student-api';
import { evaluate } from '../lib/reuse';

export default defineSpatialAlgorithm({
  id: 'adaptive-transformation',
  label: '03 Adaptive transformation',
  run(ctx) {
    // Resolve field defaults exactly as the Analyse panel does.
    const nodes = ctx.design.nodes.map(n => ({ ...n, custom: ctx.nodeCustom(n.id) }));
    const study = evaluate({ design: { ...ctx.design, nodes }, metrics: ctx.metrics, nodeAt: cell => ctx.nodeAt(cell) });

    // Return a preview. Only Apply will change the current scenario.
    return { kind: 'transformation', summary: study.summary, operations: study.operations };
  },
});
