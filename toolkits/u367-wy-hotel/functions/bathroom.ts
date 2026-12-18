import { defineFunction } from '@student-api';

/** Showers and toilets shared by the guests of one floor. */
export default defineFunction({
  id: 'bathroom',
  label: 'Shared bathroom',
  colour: '#5fb3b3',
  facade: { windowFraction: 0.15 },
  custom: {
    // Own defaults: noise medium, privacy semi-private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'semi-private' },
  },
});
