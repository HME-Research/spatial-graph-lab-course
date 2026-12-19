import { defineSpatialAlgorithm, type TransformationResult } from '@student-api';
import { survey } from '../lib/routes';

function stop(summary: string): TransformationResult {
  return { kind: 'transformation', operations: [], summary };
}

export default defineSpatialAlgorithm({
  id: 'hall-door', label: 'Add a hall door',
  parameters: {},
  run(ctx) {
    // Sort first so exact ties favour the lowest hall ID, then bath ID.
    const { nodes, edges } = ctx.design;
    const ordered = [...nodes].sort((a, b) => a.id - b.id);
    const halls = ordered.filter(n => n.function === 'circulation');
    const baths = ordered.filter(n => n.function === 'bathroom' && ctx.nodeCustom(n.id).sharedBath === true);
    if (!baths.length) return stop('No shared bathroom.');
    const targets = new Set(baths.map(b => b.id));
    const base = survey(nodes, edges, targets);
    if (!base.count) return stop('No bedrooms.');
    if (base.served === base.count) return stop('Every bedroom already has a clear route.');

    // Consider only new doors through an existing, unshifted wall.
    let best: { source: number; target: number; served: number; total: number } | undefined;
    for (const h of halls) {
      for (const b of baths) {
        if (h.position[2] !== b.position[2] || h.size[2] !== 1 || b.size[2] !== 1) continue;
        if (!ctx.canRelate(h.id, b.id) || !ctx.touches(h.id, b.id)) continue;
        if ([h.id, b.id].some(id => ctx.metrics.value('boundary-adjusted', id) === true)) continue;

        // Try one extra edge on a copy and require a strict increase in coverage.
        const door = { source: h.id, target: b.id };
        const test = survey(nodes, [...edges, door], targets);
        if (test.served <= base.served) continue;
        // Maximise clear bedrooms first. Then minimise their total steps.
        if (!best || test.served > best.served || (test.served === best.served && test.total < best.total))
          best = { ...door, served: test.served, total: test.total };
      }
    }
    if (!best) return stop('No eligible hall door improves coverage.');
    // Propose just one door. The user decides whether to apply it.
    const { source, target, served, total } = best;
    return { kind: 'transformation',
      summary: 'Hall #' + source + ' to bath #' + target + '. Clear bedrooms: ' +
        base.served + ' to ' + served + ' of ' + base.count + '. Total: ' + total + ' steps.',
      operations: [{ op: 'add-edge', source, target, relationship: 'access' }] };
  },
});
