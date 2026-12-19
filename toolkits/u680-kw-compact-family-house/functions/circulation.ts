import { defineFunction } from '@student-api';

// Hall rooms share a colour and a default window fraction.
export default defineFunction({
  id: 'circulation', label: 'Hall', colour: '#897974',
  facade: { windowFraction: 0.18 },
});
