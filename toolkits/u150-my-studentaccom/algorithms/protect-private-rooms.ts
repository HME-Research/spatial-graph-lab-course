import { defineSpatialAlgorithm, type SpatialOperation } from '@student-api';
import { stepsFrom } from '../lib/bfs';
import { privacyTest } from '../lib/privacy';
import hallway from '../functions/hallway';
import entrance from '../functions/entrance';

/**
 * Protect private rooms: runs the same privacy test as "Exposed private rooms" (lib/privacy.ts)
 * and fixes what it finds. Each door joining a communal room straight to a private room is closed
 * off. If that private room then has no way in from the shared rooms, it first gets a new door to
 * a shared room beside it (a Hallway if possible, then an Entrance, then any other). At the end it
 * runs the test again on the changed design and reports the new count (0 = fixed).
 */
export default defineSpatialAlgorithm({
  id: 'protect-private-rooms',
  label: 'Protect private rooms',
  run(ctx) {
    // 1. Read who uses each room, and every door with its "closed off" value.
    const privacyOf = (id: number) => ctx.nodeCustom(id).privacy;
    const rooms = [...ctx.design.nodes].sort((a, b) => a.id - b.id);
    const roomIds = rooms.map((room) => room.id);
    const shared = rooms.filter((room) => privacyOf(room.id) === 'shared');
    const doors = ctx.design.edges.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target, custom: ctx.edgeCustom(edge.id) }));

    // 2. Run the privacy test (the same one as the analysis). Nothing exposed: nothing to change.
    const before = privacyTest(roomIds, doors, privacyOf);
    if (before.exposed.length === 0) {
      return { kind: 'transformation', summary: 'Nothing to change: Exposed private rooms finds 0 exposed rooms.', operations: [] };
    }

    // 3. The doors people can still use once every bad door the test found is closed off.
    const badDoors = doors.filter((door) => before.badDoors.includes(door));
    const doorsAfter: { source: number; target: number; custom: { [key: string]: unknown } }[] = doors.filter((door) => !badDoors.includes(door));

    // Which shared room to choose first: a Hallway, then an Entrance, then any other.
    const order = (fn: string) => (fn === hallway.id ? 0 : fn === entrance.id ? 1 : 2);

    const operations: SpatialOperation[] = [];
    let added = 0;
    for (const bad of badDoors) {
      const room = privacyOf(bad.source) === 'private' ? bad.source : bad.target;

      // 4. Can the private room be reached from the shared rooms without any communal room?
      const reached = stepsFrom(shared.map((r) => r.id), doorsAfter, (id) => privacyOf(id) !== 'communal');
      if (!reached.has(room)) {
        // 5. No: add a door to a shared room that touches it, on the same level.
        const level = rooms.find((r) => r.id === room)!.position[2];
        const beside = shared
          .filter((r) => r.position[2] === level && ctx.touches(r.id, room) && ctx.canRelate(r.id, room))
          .sort((a, b) => order(a.function) - order(b.function))[0];
        // No shared room beside it: leave this door open, so the room keeps a way in.
        if (!beside) {
          doorsAfter.push(bad);
          continue;
        }
        operations.push({ op: 'add-edge', source: beside.id, target: room, relationship: 'access' });
        doorsAfter.push({ source: beside.id, target: room, custom: {} });
        added += 1;
      }

      // 6. Close off the bad door.
      operations.push({ op: 'set-edge-custom-attribute', edgeId: bad.id, key: 'closedOff', value: true });
    }

    // 7. Run the privacy test again on the changed doors, and report before and after.
    const after = privacyTest(roomIds, doorsAfter, privacyOf);
    const closed = operations.length - added;
    const left = after.exposed.length === 0 ? '' : ` Not fixed (no shared room beside them): ${after.exposed.join(', ')}.`;
    return {
      kind: 'transformation',
      summary: `Exposed private rooms: ${before.exposed.length} before, ${after.exposed.length} after. Closed off ${closed} door(s), added ${added} door(s) to shared rooms.${left}`,
      operations,
    };
  },
});
