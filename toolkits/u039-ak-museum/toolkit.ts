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
      visibleSpaces: { kind: 'text', label: 'Visible spaces (comma-separated IDs)', default: '' },
    },
  },
});
