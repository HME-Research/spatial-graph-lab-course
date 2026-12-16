import { defineFunction } from '@student-api';

// Set the starting noise level for this Function.
export default defineFunction({
  id: 'basketball-court',
  label: "Basketball court",
  colour: '#d37b3e',
  custom: { noiselevel: { kind: 'enum', values: ['Quiet', 'Moderate', 'Loud'], default: 'Loud' } },
});
