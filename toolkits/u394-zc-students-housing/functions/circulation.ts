import { defineFunction } from '@student-api';

// Set shared routes between rooms.
export default defineFunction({
  id: 'circulation',
  label: 'Circulation',
  colour: '#9aa6b2',
  facade: { windowFraction: 0.1 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'shared' },
    occupancy: { kind: 'number', min: 0, default: 4 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'moderate' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 3 },
  },
});
