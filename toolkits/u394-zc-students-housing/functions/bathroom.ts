import { defineFunction } from '@student-api';

// Set a bathroom as a semi-private room.
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#6c8fc7',
  facade: { windowFraction: 0.2 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'semi-private' },
    occupancy: { kind: 'number', min: 0, default: 1 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'moderate' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 1 },
  },
});
