import { defineFunction } from '@student-api';

// Hall or passage connecting the existing rooms.
export default defineFunction({
  id: 'circulation',
  label: 'Circulation',
  colour: '#A8B3BA',
  facade: { windowFraction: 0.18 },
});
