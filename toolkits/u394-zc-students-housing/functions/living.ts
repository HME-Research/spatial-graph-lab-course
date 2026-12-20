import { defineFunction } from '@student-api';

// Set the shared living room.
export default defineFunction({
  id: 'living',
  label: 'Living room',
  colour: '#d9b66f',
  facade: { windowFraction: 0.65 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'shared' },
    occupancy: { kind: 'number', min: 0, default: 6 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'moderate' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 4 },
  },
});
