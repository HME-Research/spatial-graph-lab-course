import { defineFunction } from '@student-api';

/** Luggage and linen storage, for reception staff only. */
export default defineFunction({
  id: 'storage',
  label: 'Storage',
  colour: '#8d6e63',
  facade: { windowFraction: 0 },
  custom: {
    // Own defaults: noise medium, privacy private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
  },
});
