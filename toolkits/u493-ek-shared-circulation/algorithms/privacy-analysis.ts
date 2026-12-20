import { defineDesignAnalysis } from '@student-api';
import { checkPrivacy } from '../lib/privacy';

// Read both room flags with the project's defaults and individual overrides.
export default defineDesignAnalysis({
  id: 'privacy-analysis',
  label: 'Privacy Analysis',
  description: 'Find rooms that require private transit from the entrance. All access and open links count in both directions, including unresolved links.',
  inputs: [],
  uses: {
    functions: ['entrance'],
    nodeFields: ['isPrivate', 'requiresIndependentAccess'],
  },
  run({ design, functions }) {
    // Ask for one entrance instead of choosing an arbitrary starting room.
    const result = checkPrivacy(design);
    if (!result.affected) {
      return {
        kind: 'analysis',
        text: result.entranceCount === 0
          ? 'No entrance found. Add one Entrance room.'
          : `Found ${result.entranceCount} entrances. Keep exactly one Entrance room.`,
      };
    }

    // Use Function labels and IDs to distinguish rooms with the same use.
    const { affected, transit, alternatives, unreachable } = result;
    const labels = new Map(functions.map(fn => [fn.id, fn.label]));
    const names = new Map(design.nodes.map(room =>
      [room.id, `${labels.get(room.function) ?? room.function} #${room.id}`]));
    const list = (ids: Iterable<number>) => Array.from(ids, id => names.get(id)).join(', ') || 'None';
    const routes = [...transit].map(([id, targets]) => `${names.get(id)} → ${list(targets)}`);

    // Keep both roles visible when an affected room also serves as a passage.
    const nodeValues: Record<number, string> = {};
    for (const id of affected) nodeValues[id] = 'Affected';
    for (const id of transit.keys()) {
      nodeValues[id] = affected.has(id) ? 'Affected + private transit' : 'Private transit';
    }
    for (const id of unreachable) nodeValues[id] = 'Unreachable';

    // Each arrow points from an unavoidable room to its dependent destinations.
    const lines = [
      `Independent access conflicts: ${affected.size}`,
      `Affected rooms: ${list(affected)}`,
      `Unavoidable private transit rooms: ${routes.join('; ') || 'None'}`,
    ];
    if (alternatives.length) lines.push(`No single mandatory room: ${list(alternatives)}`);
    lines.push(`Unreachable rooms: ${unreachable.size}${unreachable.size ? ' — ' + list(unreachable) : ''}`);
    // The app accepts at most 300 characters in the summary.
    let text = lines.join(' · ');
    if (text.length > 300) {
      const ids = (rooms: Iterable<number>) => Array.from(rooms, id => `#${id}`).join(', ') || 'None';
      const links = [...transit].map(([id, targets]) => `#${id} → ${ids(targets)}`);
      text = [
        lines[0], `Affected: ${ids(affected)}`, `Transit: ${links.join('; ') || 'None'}`,
        `No single mandatory room: ${ids(alternatives)}`,
        `Unreachable rooms: ${unreachable.size} (${ids(unreachable)})`,
      ].join(' · ');
    }

    // For dense graphs, keep every dependency in the room values instead of truncating it.
    if (text.length > 300) {
      text = `${lines[0]} · Private transit rooms: ${transit.size} · Unreachable rooms: ${unreachable.size} · See room values for details.`;
      for (const room of design.nodes) {
        const id = room.id;
        if (!nodeValues[id]) continue;
        const targets = transit.get(id);
        const links = targets ? ' → ' + targets.map(target => `#${target}`).join(', ') : '';
        const note = alternatives.includes(id) ? ' (no single mandatory room)' : '';
        nodeValues[id] = `${nodeValues[id]}: ${names.get(id)}${note}${links}`;
      }
    }
    return { kind: 'analysis', value: affected.size, text, nodeValues };
  },
});
