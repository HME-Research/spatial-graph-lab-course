import { defineDesignAnalysis } from '@student-api';
import { prepare } from '../lib/coverage';

export default defineDesignAnalysis({
  id: 'shelter-coverage-assessment',
  label: 'Shelter Coverage Assessment',
  description: 'Maximise the number of residents with a reachable place. Highlight homes with unmet demand.',
  inputs: [{ kind: 'number', label: 'Maximum steps', min: 0, default: 3 }],
  uses: {
    functions: ['residential', 'emergency-shelter', 'resource-hub'],
    nodeFields: ['residentCount', 'shelterCapacity', 'temporaryCapacity', 'shelterActive', 'canConvert'],
  },
  run({ design, inputs }) {
    // Count each person and shelter place at most once.
    const { residents, capacity, served, coverage, unmet } = prepare(design.nodes, design.edges, inputs[0] ?? 3).assess();
    return {
      kind: 'analysis',
      text: `Residents: ${residents}. Capacity: ${capacity}. Served: ${served}. Unserved: ${residents - served}. Coverage: ${coverage}.`,
      highlightNodes: unmet,
    };
  },
});
