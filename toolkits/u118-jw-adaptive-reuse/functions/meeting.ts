import { defineFunction } from '@student-api';

// A room for shared work and client visits.
export default defineFunction({
  id: 'meeting',
  label: 'Meeting room',
  colour: '#8063A5',
  facade: { windowFraction: 0.38 },
});
