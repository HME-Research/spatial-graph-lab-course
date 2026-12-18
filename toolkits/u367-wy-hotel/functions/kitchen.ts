import { defineFunction } from '@student-api';

/** The self-catering kitchen shared by all guests. */
export default defineFunction({
  id: 'kitchen',
  label: 'Shared kitchen',
  colour: '#d98c2b',
  facade: { windowFraction: 0.5 },
  custom: {
    // Own defaults: noise loud, privacy public.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'loud' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'public' },
  },
});
