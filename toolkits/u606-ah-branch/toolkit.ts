import { defineToolkit } from '@student-api';

// Every room has one editable noise level in Properties.
export default defineToolkit({
  name: 'u606-ah-branch',
  custom: {
    nodes: { noise_levels: { kind: 'enum', label: 'Noise levels', values: ['Quiet', 'Moderate', 'Loud'] } },
  },
});
