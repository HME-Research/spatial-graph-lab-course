import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';

/**
 * Ramp the steps (transformation).
 *
 * Rule: a step (a relationship with Step-free = no) is fixed only where it is the barrier, that is
 * where one of its rooms can already be reached step-free from the Entrance and the other cannot.
 * If both rooms are on the same storey, its Step-free value is set to yes (a ramp or a levelled
 * threshold). A step between two storeys (a stair) is left alone and reported: a ramp cannot fix it.
 * Steps whose two rooms are both already reachable are skipped. The search is repeated until no
 * step is left to fix, so a step that only becomes the barrier after another fix is found too.
 */
export default defineSpatialAlgorithm({
  id: 'ramp-the-steps',
  label: 'Ramp the steps',
  run(ctx) {
    // Step 1: find the start room(s): every room whose Function is Entrance.
    const entrances = ctx.design.nodes.filter((room) => room.function === 'entrance').map((room) => room.id);
    if (entrances.length === 0) {
      return { kind: 'transformation', summary: 'No Entrance room found: give one room the Function Entrance.', operations: [] };
    }

    // Step 2: read every relationship's Step-free value (yes unless it is set to no).
    const stepFree = new Map<number, boolean>();
    for (const edge of ctx.design.edges) stepFree.set(edge.id, ctx.edgeCustom(edge.id).stepFree !== false);

    const ramped: number[] = [];
    let stairs: number[] = [];
    let reached = new Set<number>();

    while (true) {
      // Step 3: find every room you can reach step-free from the Entrance (breadth-first search).
      reached = reachStepFree(ctx.design.edges, entrances, stepFree);

      // Step 4: list the steps where one room is reached and the other is not.
      const barriers = ctx.design.edges.filter(
        (edge) => !stepFree.get(edge.id) && reached.has(edge.source) !== reached.has(edge.target),
      );

      // Step 5: split them: same storey → can be ramped; different storeys → a stair.
      const toRamp = barriers.filter((edge) => storeyOf(ctx, edge.source) === storeyOf(ctx, edge.target));
      stairs = barriers.filter((edge) => storeyOf(ctx, edge.source) !== storeyOf(ctx, edge.target)).map((edge) => edge.id);

      // Step 6: is there no step left to ramp? Then stop.
      if (toRamp.length === 0) break;

      // Step 7: mark those steps as step-free, then search again from step 3.
      for (const edge of toRamp) {
        stepFree.set(edge.id, true);
        ramped.push(edge.id);
      }
    }

    // Step 8: the steps still set to no between two reached rooms are skipped (not barriers).
    const skipped = ctx.design.edges
      .filter((edge) => !stepFree.get(edge.id) && reached.has(edge.source) && reached.has(edge.target))
      .map((edge) => edge.id);

    // Step 9: one operation per ramped step: set its Step-free value to yes.
    const operations: SpatialOperation[] = ramped.map((edgeId) => ({
      op: 'set-edge-custom-attribute',
      edgeId,
      key: 'stepFree',
      value: true,
    }));

    // Step 10: write the summary: ramped, skipped and stairs left, by room names.
    const list = (ids: number[]) => ids.map((id) => edgeName(ctx, id)).join(', ');
    const parts = [
      ramped.length === 0 ? 'No step needs a ramp.' : `Ramped ${ramped.length}: ${list(ramped)}.`,
      skipped.length === 0 ? '' : `Skipped ${skipped.length} (both rooms already reachable): ${list(skipped)}.`,
      stairs.length === 0 ? '' : `Stairs left (need a lift, not a ramp): ${list(stairs)}.`,
    ];
    return { kind: 'transformation', summary: parts.filter((p) => p !== '').join(' '), operations };
  },
});

/** Breadth-first search from the entrances, following only step-free relationships. */
function reachStepFree(
  edges: readonly { id: number; source: number; target: number }[],
  starts: number[],
  stepFree: Map<number, boolean>,
): Set<number> {
  const reached = new Set<number>(starts);
  const queue = [...starts];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (!stepFree.get(edge.id)) continue;
      const other = edge.source === current ? edge.target : edge.target === current ? edge.source : undefined;
      if (other !== undefined && !reached.has(other)) {
        reached.add(other);
        queue.push(other);
      }
    }
  }
  return reached;
}

/** The storey (level) of a room: the z of its position. */
function storeyOf(ctx: { design: { nodes: readonly { id: number; position: readonly number[] }[] } }, id: number): number {
  return ctx.design.nodes.find((room) => room.id === id)!.position[2]!;
}

/** "Hall–Bathroom": the names of the two rooms of a relationship. */
function edgeName(
  ctx: {
    design: { edges: readonly { id: number; source: number; target: number }[]; nodes: readonly { id: number; function: string }[] };
    nodeCustom(id: number): { readonly [key: string]: unknown };
  },
  edgeId: number,
): string {
  const edge = ctx.design.edges.find((e) => e.id === edgeId)!;
  const name = (id: number) => {
    const value = ctx.nodeCustom(id).roomName;
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
    const room = ctx.design.nodes.find((r) => r.id === id);
    return `${room ? room.function : 'room'} ${id}`;
  };
  return `${name(edge.source)}–${name(edge.target)}`;
}
