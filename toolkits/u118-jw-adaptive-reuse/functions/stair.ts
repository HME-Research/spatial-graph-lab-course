import { defineFunction } from '@student-api';

// Space reserved for vertical access. A node does not generate stair geometry.
export default defineFunction({
  id: 'stair',
  label: 'Stair zone',
  colour: '#8D6947',
  facade: { windowFraction: 0.2 },
});
