import { defineToolkit } from '@student-api';

// Use the same permissions for all museum rooms and relationships.
export default defineToolkit({
  name: 'u039-ak-connectivity',
  custom: {
    nodes: { connectable: { kind: 'boolean', default: true, label: 'Allow a new door' } },
    edges: { walkable: { kind: 'boolean', default: true, label: 'Use for movement' } },
  },
});
