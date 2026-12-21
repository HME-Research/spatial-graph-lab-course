import { defineFunction } from '@student-api';

// Enclosed workspace. Record its use rate and minimum retained work area.
export default defineFunction({
  id: 'office',
  label: 'Office',
  colour: '#456E9C',
  facade: { windowFraction: 0.42 },
});
