import { defineToolkit } from '@student-api';

export default defineToolkit({
  name: 'u039-ak-museum',
  custom: {
    edges: {
      walkable: { kind: 'boolean', label: 'Walkable', default: true },
    },
    nodes: {
      exhibitionStatus: { kind: 'enum', label: 'Exhibition Status', values: ['Temporary', 'Permanent'],
        default: 'Temporary', description: 'Only galleries marked Permanent form the fixed exhibition.' },
      sharedCirculation: { kind: 'boolean', label: 'Shared Circulation', default: false,
        description: 'Allow shared access through this room. Entrance and Gallery keep their own roles.' },
    },
  },
});
