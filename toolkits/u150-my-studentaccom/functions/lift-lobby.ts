import { defineFunction } from '@student-api';

/** Lift lobby: the landing outside the flat's front door, used by everyone in the building. */
export default defineFunction({
  id: 'lift-lobby',
  label: 'Lift lobby',
  colour: '#5d6470',
  facade: { windowFraction: 0.2 },
  custom: {
    privacy: { kind: 'enum', values: ['communal', 'shared', 'private'], default: 'communal' },
    beds: { kind: 'number', min: 0, default: 0 },
  },
});
