import { defineToolkit } from '@student-api';

export default defineToolkit({
  name: 'u751-lc-library',
  defaultDesign: 'u751-lc-design-a',
  custom: {
    nodes: {
      activity_noise: {
        label: 'Activity Noise',
        kind: 'number',
        min: 1,
        max: 3,
        default: 2,
        description: '1 = Quiet, 2 = Moderate, 3 = Active',
      },
      wayfinding_sign: {
        label: 'Wayfinding Sign',
        kind: 'boolean',
        description: 'Yes if the room is at least three steps from the entrance.',
      },
    },
  },
});
