import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';

// Give shared rooms next to private rooms an intermediate privacy classification.
export default defineSpatialAlgorithm({
  id: 'soften-privacy-transitions',
  label: 'Soften privacy transitions',
  run(ctx) {
    const privacyByRoom = new Map<number, string>();
    const roomsToAdjust = new Set<number>();

    // Read each room's effective privacy value, including Function defaults.
    for (const room of ctx.design.nodes) {
      const privacy = ctx.nodeCustom(room.id).privacy;
      if (typeof privacy === 'string') privacyByRoom.set(room.id, privacy);
    }

    // Find shared rooms directly connected to a private room.
    for (const edge of ctx.design.edges) {
      const sourcePrivacy = privacyByRoom.get(edge.source);
      const targetPrivacy = privacyByRoom.get(edge.target);
      if (sourcePrivacy === 'shared' && targetPrivacy === 'private') roomsToAdjust.add(edge.source);
      if (targetPrivacy === 'shared' && sourcePrivacy === 'private') roomsToAdjust.add(edge.target);
    }

    // Change each shared-side room only once to create a one-level privacy transition.
    const operations: SpatialOperation[] = [...roomsToAdjust].map((nodeId) => ({
      op: 'set-node-custom-attribute',
      nodeId,
      key: 'privacy',
      value: 'semi-private',
    }));

    // Report which room classifications will change and preserve a clear no-change result.
    const roomList = [...roomsToAdjust].map((nodeId) => `#${nodeId}`).join(', ');
    const summary = roomsToAdjust.size === 0
      ? 'No direct shared-to-private connections found; no privacy values changed.'
      : `Set ${roomsToAdjust.size} shared room(s) to semi-private: ${roomList}. This softens the direct privacy jump without changing room geometry.`;

    return { kind: 'transformation', summary, operations };
  },
});
