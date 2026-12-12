import { defineFunction } from '@student-api';
import { startingWindows } from '../lib/openings';

// Starting values for a new service space.
export default defineFunction({
  id: 'service',
  label: 'Service space',
  colour: '#887599',
  facade: { windowFraction: 0.1 },
  custom: {
    windowWalls: { kind: 'text', default: startingWindows },
  },
});
