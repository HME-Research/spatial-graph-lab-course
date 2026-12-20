import { defineFunction } from '@student-api';

// Set a common room for residents to meet.
export default defineFunction({
  id: 'shared-lounge',
  label: 'Shared lounge',
  colour: '#d9b66f',
  facade: { windowFraction: 0.65 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'shared' },
    occupancy: { kind: 'number', min: 0, default: 6 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'moderate' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 4 },
  },
});
