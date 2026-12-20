import { defineFunction } from '@student-api';

// Set a shared kitchen for residents.
export default defineFunction({
  id: 'shared-kitchen',
  label: 'Shared kitchen',
  colour: '#f3aa55',
  facade: { windowFraction: 0.45 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'shared' },
    occupancy: { kind: 'number', min: 0, default: 4 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'loud' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 5 },
  },
});
