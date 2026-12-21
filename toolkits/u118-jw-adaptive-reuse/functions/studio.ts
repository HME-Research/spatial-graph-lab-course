import { defineFunction } from '@student-api';

// Open workspace. Use two vertical cells to represent a double-height volume.
export default defineFunction({
  id: 'studio',
  label: 'Open studio',
  colour: '#2C8586',
  facade: { windowFraction: 0.55 },
});
