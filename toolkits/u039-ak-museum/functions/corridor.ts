import { defineFunction } from '@student-api';

// A shared passage that can be revisited after visiting a gallery.
export default defineFunction({
  id: 'corridor',
  label: 'Corridor',
  colour: '#C9C2AE',
  facade: { windowFraction: 0 },
  custom: {
    sharedCirculation: { kind: 'boolean', default: true },
    exhibitionStatus: { kind: 'enum', values: ['Temporary', 'Permanent', 'N/A'], default: 'N/A' },
  },
});
