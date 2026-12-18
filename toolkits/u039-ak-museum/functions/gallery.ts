import { defineFunction } from '@student-api';

// Exhibition space visited once per complete route.
export default defineFunction({
  id: 'gallery',
  label: 'Gallery',
  colour: '#83AE98',
  facade: { windowFraction: 0 },
  custom: {
    sharedCirculation: { kind: 'boolean', default: false },
    exhibitionStatus: { kind: 'enum', values: ['Temporary', 'Permanent', 'N/A'], default: 'Temporary' },
  },
});
