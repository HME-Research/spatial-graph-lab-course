import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'corridor',
  label: "Corridor",
  colour: '#a68f7a',
  custom: { noiselevel: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Moderate' } },
});
