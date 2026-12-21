import { defineDesignAnalysis } from '@student-api';
import { depths } from '../lib/depth';

// Design analysis gives the BFS readable room names as well as IDs.
export default defineDesignAnalysis({
  id: 'spatial-depth',
  label: '01 Spatial depth (BFS)',
  description: 'Pick a start room. Colours show the minimum number of edges from that room. Unreachable rooms have no depth value.',
  inputs: [{ kind: 'node', label: 'Start room' }],
  run({design, inputs, functions}) {
    const start = inputs[0];
    if (start === undefined || !design.nodes.some(n => n.id === start))
      return { kind: 'analysis', text: 'Choose a start room.' };

    // Report all ties, counting only rooms that the search actually reached.
    const steps = depths(design.edges, start);
    const peak = Object.values(steps).reduce((a, b) => Math.max(a, b), 0);
    const far = design.nodes.filter(n => steps[n.id] === peak);
    const missing = design.nodes.length - Object.keys(steps).length;
    const names = far.map(n => '#' + n.id + ' ' +
      (functions.find(f => f.id === n.function)?.label ?? n.function)).join(', ');
    const list = names.length <= 215 ? names : far.map(n => '#' + n.id).join(', ').slice(0, 215);
    return {
      kind: 'analysis', value: peak, nodeValues: steps,
      text: 'From #' + start + ' | Unreachable: ' + missing + ' | Deepest (' + peak + ' steps): ' + list,
    };
  },
});
