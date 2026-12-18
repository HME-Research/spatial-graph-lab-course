import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';
import reception from '../functions/reception';
import { bfsSteps } from '../lib/graph';

/**
 * Privacy from depth: a BFS from the Entrance & reception gives every room its depth (steps from
 * the front door). Shallow rooms become public, middle rooms semi-private, deep rooms private.
 * Only rooms whose privacy changes are listed; rooms that cannot be reached keep their value.
 */
export default defineSpatialAlgorithm({
  id: 'privacy-from-depth',
  label: 'Privacy from depth',
  parameters: {
    publicUpTo: {
      kind: 'number', min: 0, default: 1,
      label: 'Public up to (steps)',
      description: 'Rooms this many steps or fewer from the entrance become public.',
    },
    semiPrivateUpTo: {
      kind: 'number', min: 0, default: 2,
      label: 'Semi-private up to (steps)',
      description: 'Deeper rooms up to this many steps become semi-private; deeper still become private.',
    },
  },
  run(ctx) {
    const publicUpTo = ctx.params.publicUpTo as number;
    const semiPrivateUpTo = ctx.params.semiPrivateUpTo as number;
    const nodes = ctx.design.nodes;

    // 1. Start from every Entrance & reception.
    const entrances = nodes.filter((n) => n.function === reception.id).map((n) => n.id);
    if (entrances.length === 0) {
      return { kind: 'transformation', summary: 'No Entrance & reception in this design: nothing to measure from.', operations: [] };
    }

    // 2. BFS: the depth of every room from the nearest entrance.
    const { steps } = bfsSteps(entrances, ctx.design.edges);

    // 3. Decide each room's privacy from its depth; keep only the rooms that change.
    const operations: SpatialOperation[] = [];
    const changed: string[] = [];
    const unreached: number[] = [];
    for (const n of nodes) {
      const depth = steps.get(n.id);
      if (depth === undefined) { unreached.push(n.id); continue; }
      const privacy = depth <= publicUpTo ? 'public' : depth <= semiPrivateUpTo ? 'semi-private' : 'private';
      if (ctx.nodeCustom(n.id).privacy === privacy) continue;
      operations.push({ op: 'set-node-custom-attribute', nodeId: n.id, key: 'privacy', value: privacy });
      changed.push(`${n.id} → ${privacy} (depth ${depth})`);
    }

    // 4. Summarise what changes and what was left alone.
    const kept = unreached.length > 0 ? ` ${unreached.length} room(s) not reached, kept: ${unreached.join(', ')}.` : '';
    const summary = changed.length === 0
      ? `Every reached room already has the privacy of its depth.${kept}`
      : `${changed.length} room(s) change: ${changed.join('; ')}.${kept}`;
    return { kind: 'transformation', summary, operations };
  },
});
