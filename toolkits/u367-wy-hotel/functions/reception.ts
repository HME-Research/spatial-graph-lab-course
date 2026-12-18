import { defineFunction } from '@student-api';

/** The front door and reception desk: where every guest arrives. */
export default defineFunction({
  id: 'reception',
  label: 'Entrance & reception',
  colour: '#f4c20d',
  facade: { windowFraction: 0.6 },
  custom: {
    // Own defaults: noise medium, privacy public.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'public' },
  },
});
