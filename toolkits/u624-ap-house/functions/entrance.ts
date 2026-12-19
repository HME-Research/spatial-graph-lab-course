import { defineFunction } from '@student-api';

/** Entrance (privacy: shared by default). Front door and porch: where visitors arrive. */
export default defineFunction({
  id: 'entrance',
  label: 'Entrance',
  colour: '#e8b04a',
  facade: { windowFraction: 0.3 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'shared' },
  },
});
