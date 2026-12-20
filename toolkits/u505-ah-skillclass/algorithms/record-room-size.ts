import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';

/** Record the nominal dimensions of each room on the 3 m grid. */
export default defineSpatialAlgorithm({
  id: 'record-room-size',
  label: 'Record room size',
  run(ctx) {
    const operations: SpatialOperation[] = [];
    for (const room of ctx.design.nodes) {
      // Convert horizontal grid cells to metres.
      const width = room.size[0] * 3;
      const length = room.size[1] * 3;
      const label = width + ' x ' + length + ' m (' + width * length + ' m2)';
      // Update only labels that differ from the current geometry.
      if (ctx.nodeCustom(room.id).room_size !== label) {
        operations.push({ op: 'set-node-custom-attribute', nodeId: room.id, key: 'room_size', value: label });
      }
    }
    return { kind: 'transformation', summary: operations.length + ' room size label(s) updated.', operations };
  },
});
