import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'canteen',
  label: "Canteen",
  colour: '#b75849',
  custom: { noiseLevel: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Loud' } },
});
