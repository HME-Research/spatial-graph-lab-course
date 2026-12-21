import { defineDesignAnalysis } from '@student-api';
import { privacyTest } from '../lib/privacy';

/**
 * Exposed private rooms: can someone walk from a communal space (the lift lobby) into a private
 * room without passing through the flat's shared space first? It runs the privacy test
 * (lib/privacy.ts, which uses the BFS) and shows its answer. "Protect private rooms" runs the
 * same test to decide what to fix.
 */
export default defineDesignAnalysis({
  id: 'exposed-private-rooms',
  label: 'Exposed private rooms',
  description:
    'Highlights every private room that can be reached from a communal space without passing through a shared room first.',
  inputs: [],
  uses: { nodeFields: ['privacy'], edgeFields: ['closedOff'] },
  run(ctx) {
    // 1. Read who uses each room.
    const privacy = new Map(ctx.design.nodes.map((room) => [room.id, room.custom.privacy]));

    // 2. Run the privacy test.
    const test = privacyTest(ctx.design.nodes.map((room) => room.id), ctx.design.edges, (id) => privacy.get(id));
    if (test.communal.length === 0) {
      return { kind: 'analysis', value: 0, text: 'There is no communal room (such as a Lift lobby) to start from.' };
    }

    // 3. Colour every room by its privacy, and mark the exposed ones.
    const nodeValues: Record<number, string> = {};
    for (const room of ctx.design.nodes) {
      const level = privacy.get(room.id);
      nodeValues[room.id] = test.exposed.includes(room.id) ? 'too exposed' : typeof level === 'string' ? level : 'not set';
    }

    // 4. Highlight the exposed rooms and the doors that cause it, and write the answer.
    return {
      kind: 'analysis',
      value: test.exposed.length,
      text:
        test.exposed.length === 0
          ? 'No private room is exposed: every way in passes through a shared room first.'
          : `${test.exposed.length} private room(s) can be entered without passing a shared room: ${test.exposed.join(', ')}.`,
      highlightNodes: test.exposed,
      highlightEdges: ctx.design.edges.filter((door) => test.badDoors.includes(door)).map((door) => door.id),
      nodeValues,
    };
  },
});
