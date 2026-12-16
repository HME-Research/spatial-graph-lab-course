import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'storage',
  label: "Storage",
  colour: '#998667',
  custom: { noiseLevel: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Moderate' } },
});
