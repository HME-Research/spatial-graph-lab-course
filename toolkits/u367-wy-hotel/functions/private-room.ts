import { defineFunction } from '@student-api';

/** A twin room with two single beds (2 guests). */
export default defineFunction({
  id: 'private-room',
  label: 'Private room',
  colour: '#43a047',
  facade: { windowFraction: 0.35 },
  custom: {
    // Own defaults: noise quiet, privacy private, 2 beds.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'quiet' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
    beds: { kind: 'number', min: 0, default: 2 },
  },
});
