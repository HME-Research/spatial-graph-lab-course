import { defineFunction } from '@student-api';

// Living rooms share a colour and a default window fraction.
export default defineFunction({
  id: 'living-room', label: 'Living', colour: '#12877e',
  facade: { windowFraction: 0.52 },
});
