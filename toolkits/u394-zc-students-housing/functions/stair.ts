import { defineFunction } from '@student-api';

// Set the stair that links the two floors in Design B.
export default defineFunction({
  id: 'stair',
  label: 'Stair',
  colour: '#c5c7c9',
  facade: { windowFraction: 0.1 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'shared' },
    occupancy: { kind: 'number', min: 0, default: 2 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'moderate' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 3 },
  },
});
