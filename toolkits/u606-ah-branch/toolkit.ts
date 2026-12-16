import { defineToolkit } from '@student-api';

// Every room has one editable noise level in Properties.
export default defineToolkit({
  name: 'u606-ah-branch',
  custom: {
    nodes: { noiseLevel: { kind: 'enum', label: 'Noise level', values: ['Quiet', 'Moderate', 'Loud'] } },
  },
});
