import { defineFunction } from '@student-api';

/** A small shower room that belongs to one private room and serves only the guests of that room. */
export default defineFunction({
  id: 'ensuite',
  label: 'En-suite bathroom',
  colour: '#3949ab',
  facade: { windowFraction: 0.15 },
  custom: {
    // Own defaults: noise medium, privacy private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
  },
});
