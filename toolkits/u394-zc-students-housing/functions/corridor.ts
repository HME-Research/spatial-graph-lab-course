import { defineFunction } from '@student-api';

// Set circulation as a shared route through the home.
export default defineFunction({
  id: 'corridor',
  label: 'Corridor',
  colour: '#9aa6b2',
  facade: { windowFraction: 0.1 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'shared' },
    occupancy: { kind: 'number', min: 0, default: 4 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'moderate' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 3 },
  },
});
