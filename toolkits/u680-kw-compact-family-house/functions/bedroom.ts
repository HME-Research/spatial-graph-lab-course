import { defineFunction } from '@student-api';

// Bedroom rooms share a colour and a default window fraction.
export default defineFunction({
  id: 'bedroom', label: 'Bedroom', colour: '#5964a6',
  facade: { windowFraction: 0.36 },
});
