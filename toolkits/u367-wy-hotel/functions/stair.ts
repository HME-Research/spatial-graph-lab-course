import { defineFunction } from '@student-api';

/** A stair between the two levels. */
export default defineFunction({
  id: 'stair',
  label: 'Stair',
  colour: '#56606e',
  facade: { windowFraction: 0.2 },
  custom: {
    // Own defaults: noise medium, privacy semi-private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'semi-private' },
  },
});
