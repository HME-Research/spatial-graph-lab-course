import { defineFunction } from '@student-api';

/** A corridor that leads guests to their rooms. */
export default defineFunction({
  id: 'corridor',
  label: 'Corridor',
  colour: '#cfcfcf',
  facade: { windowFraction: 0.1 },
  custom: {
    // Own defaults: noise medium, privacy semi-private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'semi-private' },
  },
});
