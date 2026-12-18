import { defineFunction } from '@student-api';

// Common space that can be revisited after a gallery.
export default defineFunction({
  id: 'atrium', label: 'Atrium', colour: '#D9BC80',
  custom: {
    sharedCirculation: { kind: 'boolean', default: true },
    exhibitionStatus: { kind: 'enum', values: ['Temporary', 'Permanent', 'N/A'], default: 'N/A' },
  },
});
