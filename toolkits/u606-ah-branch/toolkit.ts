import { defineToolkit } from '@student-api';

// Record how many people use each space.
export default defineToolkit({
  name: 'u606-ah-branch',
  custom: {
    nodes: {
      occupancy: {
        kind: 'number',
        min: 0,
        label: 'Occupancy (people)',
        description: 'How many people use this space at the same time.',
      },
    },
  },
});

