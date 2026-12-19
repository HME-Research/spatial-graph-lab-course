import { defineDesignAnalysis } from '@student-api';
import { survey, assess, platforms } from '../lib/routes';

export default defineDesignAnalysis({
  id: 'reach', label: 'Green within reach',
  uses: { functions: ['home', 'garden'], nodeFields: ['usable', 'capacity'], edgeFields: ['metres','stairs'] },
  inputs: [
    { kind: 'number', label: 'Route limit (m)', min: 0, default: 15 },
    { kind: 'number', label: 'Exclude stairs (0 no, 1 yes)', min: 0, max: 1, default: 0 },
  ],
  run({ design, inputs }) {
    // Read each public route once.
    const routes = survey(design.nodes, design.edges.map(edge => ({
      ...edge, metres: edge.custom.metres, stairs: edge.custom.stairs,
    })), inputs[1] === 1);
    if (typeof routes === 'string') return { kind: 'analysis', text: routes };
    const gardens = platforms(design.nodes, (id,key) => design.nodes.find(n => n.id === id)?.custom[key]);
    if (typeof gardens === 'string') return { kind: 'analysis', text: gardens };
    // Report ties and keep zero distinct from missing data.
    const rows = assess(routes, gardens, inputs[0] ?? 15);
    const minimum = Math.min(...rows.map(row => row.area));
    return { kind: 'analysis', value: minimum,
      nodeValues: Object.fromEntries(rows.map(row => [row.home, row.area])),
      highlightNodes: rows.filter(row => row.area === minimum).map(row => row.home),
      text: 'ID: nearest / m² · ' + rows.map(row => row.home + ': ' +
        (isFinite(row.nearest) ? +row.nearest.toFixed(2) + 'm' : 'unreachable') + '/' + row.area).join(' · ') };
  },
});
