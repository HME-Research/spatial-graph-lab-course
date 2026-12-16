import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'swimming-pool',
  label: "Swimming pool",
  colour: '#368f9e',
  custom: { noise_levels: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Loud' } },
});
