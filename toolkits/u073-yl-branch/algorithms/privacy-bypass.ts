import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';
import { audit } from '../privacy';

export default defineSpatialAlgorithm({
  id: 'privacy-bypass',
  label: 'Add privacy bypass',
  run(ctx) {
    // Simulate proposed doors on a copy. Apply is left to the user.
    const { nodes, edges } = ctx.design;
    const links = [...edges].map(e => ({ source: e.source, target: e.target }));
    const operations: SpatialOperation[] = [];
    const ordered = [...nodes].sort((a,b) => a.id - b.id);
    const level = (id: number) => ctx.nodeCustom(id).privacy;
    while (true) {
      const result = audit(ordered, links, level);
      if (!result) return { kind: 'transformation', operations, summary: 'Set exactly one public entrance.' };
      // Find the first eligible target and source in ascending ID order.
      let door: { source: number; target: number } | undefined;
      for (const target of result.conflicts) {
        const source = ordered.find(n => result.safe.has(n.id)
          && n.position[2] === target.position[2] && ctx.touches(n.id, target.id));
        if (source) {
          door = { source: source.id, target: target.id };
          break;
        }
      }
      // Stop when all conflicts are resolved or no direct door fits.
      if (!door) return {
        kind: 'transformation', operations,
        summary: `New doors: ${operations.length}. Conflicts left: ${result.conflicts.length}. Unreachable shared rooms: ${result.isolated.length}.`,
      };
      // Search again after each door to avoid redundant connections.
      links.push(door);
      operations.push({ op: 'add-edge', ...door, relationship: 'access' });
    }
  },
});
