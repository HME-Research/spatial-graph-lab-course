import { defineToolkit } from '@student-api';

export default defineToolkit({
  name: 'u425-rz-green',
  custom: {
    nodes: {
      usable: { kind: 'number', min: 0, label: 'Furnished outdoor area (m²)' },
      capacity: { kind: 'number', min: 0, label: 'Maximum furnishable area (m²)' },
    },
    edges: {
      metres: { kind: 'number', min: 0, label: 'Measured route length (m)' },
      stairs: { kind: 'boolean', label: 'Requires steps' },
    },
  },
});
