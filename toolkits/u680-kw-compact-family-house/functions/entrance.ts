import { defineFunction } from '@student-api';

// Entrance rooms share a colour and a default window fraction.
export default defineFunction({
  id: 'entrance', label: 'Entrance', colour: '#c9623c',
  facade: { windowFraction: 0.22 },
});
