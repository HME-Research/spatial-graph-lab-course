import { defineFunction } from '@student-api';

// A private residential space.
export default defineFunction({
  id: 'bedroom',
  label: 'Bedroom',
  colour: '#C86075',
  facade: { windowFraction: 0.35 },
});
