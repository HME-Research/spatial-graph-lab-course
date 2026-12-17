import { defineToolkit } from '@student-api';

// Record only the views the designer enters for each space.
export default defineToolkit({
  name: 'u039-ak-museum',
  custom: {
    nodes: {
      visibleSpaces: { kind: 'text', label: 'Visible spaces (comma-separated IDs)', default: '' },
    },
  },
});
