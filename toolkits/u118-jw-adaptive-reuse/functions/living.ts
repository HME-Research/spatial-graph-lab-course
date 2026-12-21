import { defineFunction } from '@student-api';

// A shared residential space.
export default defineFunction({
  id: 'living',
  label: 'Living room',
  colour: '#769D53',
  facade: { windowFraction: 0.45 },
});
