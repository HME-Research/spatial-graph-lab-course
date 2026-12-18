import { defineFunction } from '@student-api';

// Common space that can be revisited after a gallery.
export default defineFunction({
  id: 'landing', label: 'Staircase', colour: '#8FAEC5',
  custom: {
    sharedCirculation: { kind: 'boolean', default: true },
    exhibitionStatus: { kind: 'enum', values: ['Temporary', 'Permanent', 'N/A'], default: 'N/A' },
  },
});
