import { defineFunction } from '@student-api';

// Set the shared entry room and its typical use.
export default defineFunction({
  id: 'entrance',
  label: 'Entrance',
  colour: '#e87851',
  facade: { windowFraction: 0.35 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'shared' },
    occupancy: { kind: 'number', min: 0, default: 2 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'moderate' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 3 },
  },
});
