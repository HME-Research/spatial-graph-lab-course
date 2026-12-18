import { defineFunction } from '@student-api';

/** Office and rest room for staff only. */
export default defineFunction({
  id: 'staff',
  label: 'Staff office',
  colour: '#3949ab',
  facade: { windowFraction: 0.3 },
  custom: {
    // Own defaults: noise medium, privacy private.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'private' },
  },
});
