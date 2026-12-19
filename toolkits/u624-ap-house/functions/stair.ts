import { defineFunction } from '@student-api';

/** Stair (privacy: shared by default). Stair between the two floors. */
export default defineFunction({
  id: 'stair',
  label: 'Stair',
  colour: '#b07a4f',
  facade: { windowFraction: 0.15 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'shared' },
  },
});
