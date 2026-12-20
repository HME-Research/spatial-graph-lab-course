import { defineDesignAnalysis } from '@student-api';
import bedroom from '../functions/bedroom';
import circulation from '../functions/circulation';
import entrance from '../functions/entrance';
import garage from '../functions/garage';
import kitchen from '../functions/kitchen';
import livingRoom from '../functions/living-room';
import { edgeBetween, innerRoomCauses, isNoisy, roomName, sameStorey } from '../lib/bedrooms';

/**
 * Quiet bedrooms: a design analysis with no input, so it appears in Analyse › Network.
 *
 * It checks every Bedroom for two problems:
 * 1. Noise: it touches a Living room, Kitchen or Garage through a door (Access), an opening (Open),
 *    a shared wall, or because that room is directly above or below it.
 * 2. Inner room: it has no door or opening to an Entrance or Circulation room, but is joined to
 *    a Living room, Kitchen or Garage, so you reach it by walking through that room.
 * Bedrooms with a problem are highlighted; the text names the room that causes it, in a short
 * form per Bedroom ("B2: noise (Living room 1 wall); inner via Kitchen 3."). The app accepts at
 * most 300 characters of text, so if that is too long it gives only the problem Bedrooms' ids.
 *
 * `uses` lists the Function ids it names; it reads no custom fields.
 */
/** The longest text the app accepts. */
const MAX_TEXT = 300;

export default defineDesignAnalysis({
  id: 'quiet-bedrooms',
  label: 'Quiet bedrooms',
  description: 'Highlights every Bedroom that touches a Living room, Kitchen or Garage (noise) or can only be reached through one (inner room).',
  inputs: [],
  uses: { functions: [bedroom.id, livingRoom.id, kitchen.id, garage.id, entrance.id, circulation.id] },
  run(ctx) {
    const { nodes, edges } = ctx.design;
    const bedrooms = nodes.filter((room) => room.function === bedroom.id);
    // Nothing to check without Bedrooms.
    if (bedrooms.length === 0) {
      return { kind: 'analysis', value: 0, text: 'No Bedrooms yet: draw a Bedroom to check it.' };
    }

    const problemBedrooms: number[] = [];
    const lines: string[] = [];
    for (const room of bedrooms) {
      const problems: string[] = [];

      // 1. Noise: every Living room, Kitchen or Garage this Bedroom touches, and how.
      const noise: string[] = [];
      for (const other of nodes.filter(isNoisy)) {
        const edge = edgeBetween(edges, room.id, other.id);
        if (edge) {
          // A relationship: Access is a door, Open an opening.
          noise.push(`${roomName(other)} ${edge.relationship === 'access' ? 'door' : 'opening'}`);
        } else if (ctx.touches(room.id, other.id)) {
          // Touching without a relationship: a shared wall, or a floor if on another storey.
          const how = sameStorey(room, other) ? 'wall' : other.position[2] > room.position[2] ? 'above' : 'below';
          noise.push(`${roomName(other)} ${how}`);
        }
      }
      if (noise.length > 0) problems.push(`noise (${noise.join(', ')})`);

      // 2. Inner room: reached only through a Living room, Kitchen or Garage.
      const causes = innerRoomCauses(nodes, edges, room);
      if (causes.length > 0) problems.push(`inner via ${causes.map(roomName).join(' or ')}`);

      // Remember the Bedroom and its problems, in the short form "B2: noise (…); inner via …".
      if (problems.length > 0) {
        problemBedrooms.push(room.id);
        lines.push(`B${room.id}: ${problems.join('; ')}.`);
      }
    }

    // One summary sentence, then one short sentence per Bedroom with a problem.
    const summary = problemBedrooms.length === 0
      ? `All ${bedrooms.length} Bedroom(s) are quiet and private.`
      : `${problemBedrooms.length} of ${bedrooms.length} Bedroom(s) have a problem.`;
    let text = [summary, ...lines].join(' ');

    // Too long for the app (at most 300 characters): only the summary and the Bedrooms' ids.
    if (text.length > MAX_TEXT) {
      text = `${summary} Bedrooms: ${problemBedrooms.join(', ')}.`;
    }
    // Still too long (very many Bedrooms): as many ids as fit, then how many more.
    if (text.length > MAX_TEXT) {
      const shown: number[] = [];
      for (const id of problemBedrooms) {
        const next = `${summary} Bedrooms: ${[...shown, id].join(', ')} and ${problemBedrooms.length - shown.length - 1} more.`;
        if (next.length > MAX_TEXT) break;
        shown.push(id);
      }
      text = `${summary} Bedrooms: ${shown.join(', ')} and ${problemBedrooms.length - shown.length} more.`;
    }

    return {
      kind: 'analysis',
      value: problemBedrooms.length,
      text,
      highlightNodes: problemBedrooms,
    };
  },
});
