import { defineFunction } from '@student-api';

// Bathroom rooms share a colour and a default window fraction.
export default defineFunction({
  id: 'bathroom', label: 'Bathroom', colour: '#378fc0',
  facade: { windowFraction: 0.12 },
});
