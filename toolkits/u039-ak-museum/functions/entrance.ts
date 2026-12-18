import { defineFunction } from '@student-api';

// Common space that can be revisited after a gallery.
export default defineFunction({
  id: 'entrance', label: 'Entrance', colour: '#B4B4B4',
  custom: {
    sharedCirculation: { kind: 'boolean', default: true },
    exhibitionStatus: { kind: 'enum', values: ['Temporary', 'Permanent', 'N/A'], default: 'N/A' },
  },
});
