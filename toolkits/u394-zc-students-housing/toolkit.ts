import { defineToolkit } from '@student-api';

// Give every room the same privacy and occupancy fields.
export default defineToolkit({
  name: 'u394-zc-students-housing',
  custom: {
    nodes: {
      privacy: {
        kind: 'enum',
        values: ['shared', 'semi-private', 'private'],
        default: 'shared',
        label: 'Privacy level',
        description: 'How private this room should be for residents.',
      },
      occupancy: {
        kind: 'number',
        min: 0,
        default: 0,
        label: 'Occupancy (people)',
        description: 'Typical number of people using this room.',
      },
      noise: {
        kind: 'enum',
        values: ['quiet', 'moderate', 'loud'],
        default: 'moderate',
        label: 'Noise level',
        description: 'Typical noise level of this room during use.',
      },
      noiseLevel: {
        kind: 'number',
        min: 1,
        max: 5,
        default: 3,
        label: 'Noise rating (1-5)',
        description: 'Typical noise rating, from 1 (quietest) to 5 (noisiest).',
      },
    },
  },
});
