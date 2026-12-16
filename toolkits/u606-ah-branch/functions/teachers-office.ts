import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'teachers-office',
  label: "Teachers' office",
  colour: '#8d78aa',
  custom: { noiseLevel: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Quiet' } },
});
