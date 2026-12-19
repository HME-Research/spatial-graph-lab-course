import { defineFunction } from '@student-api';

/** Bathroom (privacy: private by default). Bathroom or WC: needs privacy. */
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#6c8fd6',
  facade: { windowFraction: 0.08 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'private' },
  },
});
