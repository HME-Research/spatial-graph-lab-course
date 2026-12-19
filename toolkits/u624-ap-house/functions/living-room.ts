import { defineFunction } from '@student-api';

/** Living room (privacy: shared by default). Main shared room of the house. */
export default defineFunction({
  id: 'living-room',
  label: 'Living room',
  colour: '#2fbfa5',
  facade: { windowFraction: 0.45 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'shared' },
  },
});
