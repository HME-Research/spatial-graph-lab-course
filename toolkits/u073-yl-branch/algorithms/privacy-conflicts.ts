import { defineDesignAnalysis } from '@student-api';
import { audit } from '../privacy';

export default defineDesignAnalysis({
  id: 'privacy-conflicts',
  label: 'Privacy conflict check',
  description: 'Which shared rooms require crossing a private room from the entrance?',
  inputs: [],
  uses: { functions: ['entrance'], nodeFields: ['privacy'] },
  run(ctx) {
    // Read the privacy level of each room before searching.
    const { nodes, edges } = ctx.design;
    const levels = new Map(nodes.map(n => [n.id, n.custom.privacy]));
    const result = audit(nodes, edges, id => levels.get(id));
    if (!result) return { kind: 'analysis', text: 'Set exactly one public entrance.' };
    // Highlight affected destinations, not every bedroom with two doors.
    const { conflicts, isolated, shared } = result;
    const names = (rooms: typeof conflicts) => rooms.map(r => r.function + ' ' + r.id).join(', ') || 'none';
    return {
      kind: 'analysis', value: conflicts.length,
      highlightNodes: conflicts.map(r => r.id),
      text: `Shared: ${shared.length}. Require private passage: ${names(conflicts)}. Unreachable: ${names(isolated)}.`,
    };
  },
});
