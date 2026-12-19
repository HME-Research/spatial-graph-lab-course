import { defineFunction } from '@student-api';

/** Circulation (privacy: shared by default). Hall, corridor or landing that links rooms. */
export default defineFunction({
  id: 'circulation',
  label: 'Circulation',
  colour: '#f07b3a',
  facade: { windowFraction: 0.1 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'shared' },
  },
});
