import { defineToolkit } from '@student-api';

export default defineToolkit({
  name: 'u039-ak-museum',
  custom: {
    edges: {
      walkable: { kind: 'boolean', label: 'Walkable', default: true },
    },
    nodes: {
      exhibitionStatus: { kind: 'enum', label: 'Exhibition Status', values: ['Temporary', 'Permanent', 'N/A'],
        default: 'Temporary', description: 'Choose Temporary or Permanent for galleries. N/A is for other rooms.' },
      sharedCirculation: { kind: 'boolean', label: 'Shared Circulation', default: false,
        description: 'Allow shared access through this room. Entrance and Gallery keep their own roles.' },
    },
  },
});
