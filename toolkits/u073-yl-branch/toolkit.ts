import { defineToolkit } from '@student-api';

// Give the editable fields clear labels in the flat's Properties panel.
export default defineToolkit({
  name: 'u073-yl-branch',
  custom: {
    nodes: {
      privacy: { kind: 'enum', values: ['0 Public', '1 Shared', '2 Private'], label: 'Privacy level' },
      beds: { kind: 'number', min: 0, label: 'Number of beds' },
      hasWindow: { kind: 'boolean', label: 'Has a window' },
      seats: { kind: 'number', min: 0, label: 'Number of seats' },
    },
  },
});

