import { defineFunction } from '@student-api';

// Keep the ID used by the submitted design JSON.
export default defineFunction({
  id: 'study-roon',
  label: 'Study room',
  colour: '#a58ac4',
  facade: { windowFraction: 0.6 },
  custom: {
    privacy: { kind: 'enum', values: ['shared', 'semi-private', 'private'], default: 'semi-private' },
    occupancy: { kind: 'number', min: 0, default: 4 },
    noise: { kind: 'enum', values: ['quiet', 'moderate', 'loud'], default: 'quiet' },
    noiseLevel: { kind: 'number', min: 1, max: 5, default: 2 },
  },
});
