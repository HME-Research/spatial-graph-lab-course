import { defineFunction } from '@student-api';

/** A shared bedroom with bunk beds. */
export default defineFunction({
  id: 'dorm',
  label: 'Dorm room',
  colour: '#4f7cc0',
  facade: { windowFraction: 0.35 },
  custom: {
    // Own defaults: noise quiet, privacy private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'quiet' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
  },
});
