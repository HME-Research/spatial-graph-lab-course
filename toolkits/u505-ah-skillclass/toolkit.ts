import { defineToolkit } from '@student-api';

/** Give every space its shared planning fields. */
export default defineToolkit({
  name: 'u505-ah-skillclass',
  custom: {
    nodes: {
      room_size: {
        kind: 'text',
        label: 'ROOM SIZE',
        description: 'Nominal room dimensions in metres and floor area in square metres.',
      },
      occupancy: {
        kind: 'number',
        min: 0,
        label: 'Planned occupancy',
        description: 'Estimated number of people using this space at peak occupancy.',
      },
    },
  },
});
