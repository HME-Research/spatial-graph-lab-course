import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';
import { survey, assess, platforms } from '../lib/routes';

export default defineSpatialAlgorithm({
  id: 'transfer', label: 'Redistribute outdoor space',
  parameters: {
    limit: { kind: 'number', label: 'Route limit (m)', default: 15, min: 0 },
    area: { kind: 'number', label: 'Transfer (m²)', default: 3, min: 0.1 },
    stepFree: { kind: 'boolean', label: 'Exclude stairs', default: false },
  },
  run(ctx) {
    const operations: SpatialOperation[] = [];
    const result = (summary: string) => ({ kind: 'transformation' as const, summary, operations });
    const routes = survey(ctx.design.nodes, ctx.design.edges.map(edge => ({
      ...edge, metres: ctx.edgeCustom(edge.id).metres, stairs: ctx.edgeCustom(edge.id).stairs,
    })), ctx.params.stepFree ?? false);
    if (typeof routes === 'string') return result(routes);
    const gardens = platforms(ctx.design.nodes, (id,key) => ctx.nodeCustom(id)[key]);
    if (typeof gardens === 'string') return result(gardens);
    const amount = ctx.params.area ?? 3;
    const limit = ctx.params.limit ?? 15;
    // Compare the worst served household before and after each feasible move.
    const minimum = (trial: typeof gardens) => {
      return Math.min(...assess(routes, trial, limit).map(row => row.area));
    }
    const original = minimum(gardens);
    let best = original;
    let summary = 'No feasible transfer raises the minimum. Try another amount or review routes.';
    for (const donor of gardens) {
      for (const target of gardens) {
        if (donor === target || donor.usable < amount || target.usable + amount > target.capacity) continue;
        const trial = gardens.map(garden => {
          if (garden === donor) return { ...garden, usable: donor.usable - amount };
          if (garden === target) return { ...garden, usable: target.usable + amount };
          return garden;
        });
        const score = minimum(trial);
        if (score <= best) continue;
        // Keep the first best transfer in file order.
        best = score;
        operations.length = 0;
        for (const garden of trial) {
          if (garden.id === donor.id || garden.id === target.id)
            operations.push({ op: 'set-node-custom-attribute', nodeId: garden.id, key: 'usable', value: garden.usable });
        }
        summary = amount + ' m² from ' + donor.id + ' to ' + target.id + '. Minimum ' + original + ' → ' + best + ' m².';
      }
    }
    return result(summary);
  },
});
