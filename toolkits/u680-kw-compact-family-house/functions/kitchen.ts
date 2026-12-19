import { defineFunction } from '@student-api';

// Kitchen rooms share a colour and a default window fraction.
export default defineFunction({
  id: 'kitchen', label: 'Kitchen', colour: '#ca9635',
  facade: { windowFraction: 0.35 },
});
