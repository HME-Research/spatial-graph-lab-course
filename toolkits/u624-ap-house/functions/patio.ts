import { defineFunction } from '@student-api';

/** Patio (privacy: shared by default). Outdoor or roof terrace. */
export default defineFunction({
  id: 'patio',
  label: 'Patio',
  colour: '#f4cf8a',
  facade: { windowFraction: 0.0 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'shared' },
  },
});
