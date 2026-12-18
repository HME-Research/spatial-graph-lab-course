import { defineFunction } from '@student-api';

export default defineFunction({
  id: 'toilet', label: 'Toilet', colour: '#CB9580',
  custom: {
    sharedCirculation: { kind: 'boolean', default: false },
    exhibitionStatus: { kind: 'enum', values: ['Temporary', 'Permanent', 'N/A'], default: 'N/A' },
  },
});
