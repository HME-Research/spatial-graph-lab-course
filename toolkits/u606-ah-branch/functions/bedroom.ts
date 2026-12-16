import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'bedroom',
  label: "Bedroom",
  colour: '#6483c4',
  custom: { noise_levels: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Quiet' } },
});
