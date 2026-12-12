import { defineFunction } from '@student-api';
import { startingWindows } from '../lib/openings';

// Starting values for a new bathroom.
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#5f999d',
  facade: { windowFraction: 0.15 },
  custom: {
    windowWalls: { kind: 'text', default: startingWindows },
    mechanicalVentilation: { kind: 'boolean', default: false },
  },
});
