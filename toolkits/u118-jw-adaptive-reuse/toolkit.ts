import { defineToolkit } from '@student-api';

// Keep the survey and the proposal separate so the original room use stays visible.
export default defineToolkit({
  name: 'u118-jw-adaptive-reuse',
  custom: {
    nodes: {
      // A missing observation must not be mistaken for a vacant room.
      useRate: {
        kind: 'number', min: 0, max: 100,
        label: 'Use rate (%)',
        description: 'Percentage of observed working hours when the room was in use. Leave blank if unknown.',
      },
      // Compare this requirement with the floor area left after an intervention.
      retainArea: {
        kind: 'number', min: 0,
        label: 'Minimum retained area (m2)',
        description: 'Area that must keep its current use. Enter 0 only if none must remain. Leave blank if unknown.',
      },
      // A design assumption for testing a layout, never structural approval.
      allowMezzanine: {
        kind: 'boolean', default: false,
        label: 'Consider mezzanine',
        description: 'Allow a mezzanine study inside this volume. Height, fit and access still need checking.',
      },
      // A later transformation can update this field without overwriting the original Function.
      proposedUse: {
        kind: 'enum', values: ['Unchanged', 'Bedroom', 'Living room'], default: 'Unchanged',
        label: 'Proposed use',
        description: 'Proposed reuse of a whole room. For a new room, use its own Function instead.',
      },
    },
  },
});
