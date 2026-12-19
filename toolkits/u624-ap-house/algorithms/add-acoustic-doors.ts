import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';

// Adds an acoustic door to every Access connection between a private and a shared room that has none.
export default defineSpatialAlgorithm({
  id: 'add-acoustic-doors',
  label: 'Add acoustic doors',

  run(ctx) {
    // 1. Read each room's privacy value.
    const privacy = (id: number) => ctx.nodeCustom(id).privacy;
    const operations: SpatialOperation[] = [];
    const changed: number[] = [];

    // 2. Check every connection.
    for (const edge of ctx.design.edges) {
      // 3. Skip Open connections: they have no wall, so no door can be fitted.
      if (edge.relationship === 'open') continue;
      // 4. Skip connections that already have an acoustic door.
      if (ctx.edgeCustom(edge.id).acoustic_door === true) continue;
      // 5. Keep only connections between one private and one shared room.
      const a = privacy(edge.source);
      const b = privacy(edge.target);
      const mixed = (a === 'private' && b === 'shared') || (a === 'shared' && b === 'private');
      if (!mixed) continue;
      // 6. Set acoustic_door to true on this connection.
      operations.push({ op: 'set-edge-custom-attribute', edgeId: edge.id, key: 'acoustic_door', value: true });
      changed.push(edge.id);
    }

    // 7. Return the changes and a summary for the preview.
    return {
      kind: 'transformation',
      summary:
        changed.length === 0
          ? 'Every private–shared Access connection already has an acoustic door.'
          : `Adds an acoustic door to ${changed.length} connection(s): edges ${changed.join(', ')}.`,
      operations,
    };
  },
});
