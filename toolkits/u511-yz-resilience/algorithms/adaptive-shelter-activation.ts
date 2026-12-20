import { defineSpatialAlgorithm } from '@student-api';
import { prepare } from '../lib/coverage';

export default defineSpatialAlgorithm({
  id: 'adaptive-shelter-activation',
  label: 'Adaptive Shelter Activation',
  parameters: {
    maxSteps: { kind: 'number', min: 0, default: 3, label: 'Maximum steps',
      description: 'Use the same connection limit as Shelter Coverage Assessment.' },
  },
  run(ctx) {
    // Read effective values without changing the design.
    const rooms = ctx.design.nodes.map(n => ({ id: n.id, function: n.function, custom: ctx.nodeCustom(n.id) }));
    const { assess, candidates } = prepare(rooms, ctx.design.edges, ctx.params.maxSteps ?? 3);
    const before = assess();
    let best = before;
    let chosen: number | undefined;

    // Candidates are sorted by ID. Keep the first one on equal gains.
    for (const hub of candidates) {
      const trial = assess(hub.id);
      if (trial.served > best.served) {
        best = trial;
        chosen = hub.id;
      }
    }

    // The app previews and applies this one reversible change.
    const summary = `Coverage: ${before.coverage} → ${best.coverage}. Additional residents: ${best.served - before.served}.`;
    if (chosen === undefined) {
      return { kind: 'transformation', summary: `${summary} No hub improves coverage.`, operations: [] };
    }
    return {
      kind: 'transformation',
      summary: `Resource Hub ${chosen}. ${summary}`,
      operations: [{ op: 'set-node-custom-attribute', nodeId: chosen, key: 'shelterActive', value: true }],
    };
  },
});
