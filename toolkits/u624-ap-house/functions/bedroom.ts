import { defineFunction } from '@student-api';

/** Bedroom (privacy: private by default). A bedroom: needs quiet and privacy. */
export default defineFunction({
  id: 'bedroom',
  label: 'Bedroom',
  colour: '#e0469b',
  facade: { windowFraction: 0.3 },
  custom: {
    privacy: { kind: 'enum', values: ['private', 'shared'], default: 'private' },
  },
});
