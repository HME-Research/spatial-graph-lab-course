import { defineFunction } from '@student-api';

/** Utility (privacy: shared by default). Laundry, storage or plant room. */
export default defineFunction({
  id: 'utility',
  label: 'Utility',
  colour: '#9aa3ad',
  facade: { windowFraction: 0.05 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'shared' },
  },
});
