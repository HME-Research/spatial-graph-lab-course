import { defineFunction } from '@student-api';

/** Washing machines and dryers for guests. */
export default defineFunction({
  id: 'laundry',
  label: 'Laundry',
  colour: '#9ccc65',
  facade: { windowFraction: 0.2 },
  custom: {
    // Own defaults: noise medium, privacy semi-private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'semi-private' },
  },
});
