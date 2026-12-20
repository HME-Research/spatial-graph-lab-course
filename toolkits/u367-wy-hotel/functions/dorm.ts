import { defineFunction } from '@student-api';

/** A shared bedroom with two bunk beds (4 guests). */
export default defineFunction({
  id: 'dorm',
  label: 'Dorm room',
  colour: '#1e88e5',
  facade: { windowFraction: 0.35 },
  custom: {
    // Own defaults: noise quiet, privacy private, 4 beds.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'quiet' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
    beds: { kind: 'number', min: 0, default: 4 },
  },
});
