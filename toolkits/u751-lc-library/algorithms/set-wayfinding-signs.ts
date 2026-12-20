import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';

export default defineSpatialAlgorithm({
  id: 'set-wayfinding-signs',
  label: 'Set Wayfinding Signs',

  run(ctx) {
    const { nodes, edges } = ctx.design;
    const start = 1;
    const threshold = 3;
    const key = 'wayfinding_sign';

    // Check that the entrance and the Yes/No field exist before proposing changes.
    if (!nodes.some(room => room.id === start)) {
      return { kind: 'transformation', summary: 'Entrance room #1 is missing. No changes proposed.', operations: [] };
    }
    if (!ctx.customFields.nodes.some(field => field.key === key && field.kind === 'boolean')) {
      return { kind: 'transformation', summary: 'This project needs a Yes/No Wayfinding Sign room attribute.', operations: [] };
    }

    // List direct connections in both directions.
    const connected = new Map<number, number[]>();
    for (const { id } of nodes) connected.set(id, []);
    for (const { source, target } of edges) {
      connected.get(source)!.push(target);
      connected.get(target)!.push(source);
    }

    // Visit rooms in order of increasing distance so the first route is shortest.
    const distance = new Map<number, number>([[start, 0]]);
    const queue = [start];
    for (let i = 0; i < queue.length; i++) {
      const room = queue[i]!;
      const nextDistance = distance.get(room)! + 1;
      for (const next of connected.get(room)!) {
        if (distance.has(next)) continue;
        distance.set(next, nextDistance);
        queue.push(next);
      }
    }

    // Set Yes at three steps or more, and No for closer or unreachable rooms.
    const operations: SpatialOperation[] = [];
    for (const { id } of nodes) {
      const steps = distance.get(id);
      const value = steps !== undefined && steps >= threshold;
      // Blank values differ from both Yes and No.
      if (ctx.nodeCustom(id)[key] !== value) {
        operations.push({ op: 'set-node-custom-attribute', nodeId: id, key, value });
      }
    }

    // Return the proposed updates for the app to preview.
    return {
      kind: 'transformation',
      summary: operations.length === 0
        ? 'All Wayfinding Sign values already match the three-step rule.'
        : `Wayfinding Sign updates for ${operations.length} room(s). Yes marks rooms at least three steps from entrance #1.`,
      operations,
    };
  },
});
