import { defineFunction } from '@student-api';

/** The common room where guests meet, play and talk late. */
export default defineFunction({
  id: 'lounge',
  label: 'Lounge',
  colour: '#e8603c',
  facade: { windowFraction: 0.7 },
  custom: {
    // Own defaults: noise loud, privacy public.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'loud' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'public' },
  },
});
