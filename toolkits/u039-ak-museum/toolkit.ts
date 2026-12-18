import { defineToolkit } from '@student-api';

// Designing for Change — keep access and temporary separation independent.
export default defineToolkit({
  name: 'u039-ak-museum',
  custom: {
    edges: {
      walkable: { kind: 'boolean', label: 'Walkable', default: true },
      sealable: { kind: 'boolean', label: 'Sealable', default: true,
        description: 'Can this connection be temporarily closed to separate exhibitions?' },
    },
    nodes: {
      exhibitionStatus: { kind: 'enum', label: 'Exhibition Status', values: ['Temporary', 'Permanent'],
        default: 'Temporary', description: 'Only galleries marked Permanent form the fixed exhibition.' },
      connectable: { kind: 'boolean', label: 'Connectable', default: true,
        description: 'Allow a proposed door in a shared wall of this room.' },
      visibleSpaces: { kind: 'text', label: 'Visible spaces (comma-separated IDs)', default: '' },
    },
  },
});
