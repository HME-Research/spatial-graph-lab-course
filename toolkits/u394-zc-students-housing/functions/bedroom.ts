import { defineFunction } from '@student-api';

// Set a private room for one student.
export default defineFunction({
  id: 'bedroom',
  label: 'Bedroom',
  colour: '#5ca8cb',
  facade: { windowFraction: 0.75 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'private' },
    occupancy: { kind: 'number', min: 0, default: 1 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'quiet' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 2 },
  },
});
