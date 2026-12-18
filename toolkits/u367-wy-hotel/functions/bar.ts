import { defineFunction } from '@student-api';

/** A small bar and café, open to guests and visitors. */
export default defineFunction({
  id: 'bar',
  label: 'Bar & café',
  colour: '#c0392b',
  facade: { windowFraction: 0.6 },
  custom: {
    // Own defaults: noise loud, privacy public.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'loud' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'public' },
  },
});
