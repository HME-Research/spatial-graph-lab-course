import { defineFunction } from '@student-api';

/** Luggage and linen storage, staff only. */
export default defineFunction({
  id: 'storage',
  label: 'Storage',
  colour: '#9a9a9a',
  facade: { windowFraction: 0 },
  custom: {
    // Own defaults: noise medium, privacy private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
  },
});
