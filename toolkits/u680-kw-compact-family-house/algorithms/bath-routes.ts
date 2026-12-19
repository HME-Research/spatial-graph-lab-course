import { defineDesignAnalysis } from '@student-api';
import { survey } from '../lib/routes';

export default defineDesignAnalysis({
  id: 'bath-routes', label: 'Shared bath routes',
  description: 'Count bedrooms with a route to a shared bathroom that avoids every other bedroom. Highlight failures.',
  uses: { functions: ['bedroom', 'bathroom'], nodeFields: ['sharedBath'] },
  inputs: [],
  run({ design }) {
    // Only explicitly shared bathrooms are targets.
    const targets = design.nodes.filter(n => n.function === 'bathroom' && n.custom.sharedBath === true);
    const s = survey(design.nodes, design.edges, new Set(targets.map(n => n.id)));
    if (!s.count) return { kind: 'analysis', text: 'No bedrooms.' };
    // Keep function colours and highlight failures. List distances in the panel.
    const ids = (list: number[]) => list.map(id => '#' + id).join(', ');
    let text = s.served + '/' + s.count + ' clear';
    if (!targets.length) text += ' | No shared bathroom';
    if (s.blocked.length) text += ' | Cross a bedroom: ' + ids(s.blocked);
    if (s.missing.length) text += ' | No route: ' + ids(s.missing);
    if (s.served) text += ' | Steps: ' + Object.entries(s.steps).map(([id, d]) => '#' + id + '=' + d).join(', ');
    return { kind: 'analysis', text, value: s.served,
      highlightNodes: [...s.blocked, ...s.missing] };
  },
});
