import { defineFunction } from '@student-api';

/** A twin or double room for one group. */
export default defineFunction({
  id: 'private-room',
  label: 'Private room',
  colour: '#2f4f8f',
  facade: { windowFraction: 0.35 },
  custom: {
    // Own defaults: noise quiet, privacy private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'quiet' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
  },
});
