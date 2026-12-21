import { defineFunction } from '@student-api';

// Existing or proposed washing and toilet facilities.
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#74BAD6',
  facade: { windowFraction: 0.1 },
});
