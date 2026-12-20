import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';

// Rebalance a small amount of area from a bathroom into its directly connected bedroom.
export default defineSpatialAlgorithm({
  id: 'bedroom-area-rebalance',
  label: 'Rebalance bedroom area',
  run(ctx) {
    const operations: SpatialOperation[] = [];
    const usedRooms = new Set<number>();
    const existingShiftRooms = new Set<number>();
    let eligiblePairs = 0;
    let skippedPairs = 0;

    // Keep rooms already involved in a requested boundary shift out of this conversion.
    for (const edge of ctx.design.edges) {
      if (edge.boundaryShift !== undefined && edge.boundaryShift !== 'none') {
        existingShiftRooms.add(edge.source);
        existingShiftRooms.add(edge.target);
      }
    }

    // Check that the shared wall covers the bathroom's full side on one storey.
    const bathroomHasFullSharedSide = (bathroomId: number, bedroomId: number) => {
      const bathroom = ctx.design.nodes.find((room) => room.id === bathroomId);
      const bedroom = ctx.design.nodes.find((room) => room.id === bedroomId);
      if (bathroom === undefined || bedroom === undefined) return false;
      if (bathroom.position[2] !== bedroom.position[2] || bathroom.size[2] !== bedroom.size[2]) return false;

      const overlapX = Math.min(bathroom.position[0] + bathroom.size[0], bedroom.position[0] + bedroom.size[0])
        - Math.max(bathroom.position[0], bedroom.position[0]);
      const overlapY = Math.min(bathroom.position[1] + bathroom.size[1], bedroom.position[1] + bedroom.size[1])
        - Math.max(bathroom.position[1], bedroom.position[1]);
      const besideX = (bathroom.position[0] + bathroom.size[0] === bedroom.position[0]
          || bedroom.position[0] + bedroom.size[0] === bathroom.position[0])
        && overlapY === bathroom.size[1];
      const besideY = (bathroom.position[1] + bathroom.size[1] === bedroom.position[1]
          || bedroom.position[1] + bedroom.size[1] === bathroom.position[1])
        && overlapX === bathroom.size[0];
      return besideX || besideY;
    };

    // Use an existing direct relationship and allow at most one shifted wall per room.
    for (const edge of ctx.design.edges) {
      const source = ctx.design.nodes.find((room) => room.id === edge.source);
      const target = ctx.design.nodes.find((room) => room.id === edge.target);
      if (source === undefined || target === undefined) continue;
      const bathroom = source.function === 'bathroom' ? source : target.function === 'bathroom' ? target : undefined;
      const bedroom = source.function === 'bedroom' ? source : target.function === 'bedroom' ? target : undefined;
      if (bathroom === undefined || bedroom === undefined || !ctx.touches(bathroom.id, bedroom.id)) continue;
      eligiblePairs += 1;

      // Leave bathrooms at least half a cell wide and skip rooms already being rebalanced.
      const bathroomArea = ctx.metrics.value('area', bathroom.id);
      if (typeof bathroomArea !== 'number' || bathroomArea <= 4.5
        || usedRooms.has(bathroom.id) || usedRooms.has(bedroom.id)
        || existingShiftRooms.has(bathroom.id) || existingShiftRooms.has(bedroom.id)
        || !bathroomHasFullSharedSide(bathroom.id, bedroom.id)) {
        skippedPairs += 1;
        continue;
      }

      // Move the shared wall into the bathroom so the bedroom gains 1.5 metres of depth.
      const shiftTowardBathroom = edge.source === bathroom.id ? 'toward-source' : 'toward-target';
      operations.push({ op: 'set-edge-boundary-shift', edgeId: edge.id, boundaryShift: shiftTowardBathroom });
      usedRooms.add(bathroom.id);
      usedRooms.add(bedroom.id);
    }

    // Report requested shifts and pairs that need a different spatial solution.
    const requested = operations.length;
    const summary = requested === 0
      ? `No eligible bedroom-bathroom wall found; ${eligiblePairs} pair(s) checked and ${skippedPairs} skipped.`
      : `Request ${requested} bedroom expansion(s) by shifting the shared wall 1.5 m into the bathroom; ${skippedPairs} of ${eligiblePairs} pair(s) skipped.`;

    return { kind: 'transformation', summary, operations };
  },
});
