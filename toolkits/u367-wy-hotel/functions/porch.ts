import { defineFunction } from '@student-api';

/** The covered porch in front of the main door. The designs give it open sides and a pergola roof, so the plan and 3D show the front door. */
export default defineFunction({
  id: 'porch',
  label: 'Entrance porch',
  colour: '#d81b60',
  facade: { windowFraction: 0 },
  custom: {
    // Own defaults: noise medium, privacy public.
    noise: { kind: 'enum', values: ['quiet', 'medium', 'loud'], default: 'medium' },
    privacy: { kind: 'enum', values: ['public', 'semi-private', 'private'], default: 'public' },
  },
});
