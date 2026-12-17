import { defineToolkit } from '@student-api';

// Store directional views separately from physical access.
export default defineToolkit({
  name: 'u039-ak-museum',
  custom: {
    edges: {
      walkable: { kind: 'boolean', label: 'Walkable', default: true },
    },
    nodes: {
      visibleSpaces: { kind: 'text', label: 'Visible spaces (comma-separated IDs)', default: '' },
    },
  },
});
