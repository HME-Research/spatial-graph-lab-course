import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'classroom',
  label: "Classroom",
  colour: '#598eb0',
  custom: { noiseLevel: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Quiet' } },
});
