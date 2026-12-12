import { defineFunction } from '@student-api';
import { startingWindows } from '../lib/openings';

// Starting values for a new kitchen.
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#cb873f',
  facade: { windowFraction: 0.25 },
  custom: {
    windowWalls: { kind: 'text', default: startingWindows },
    mechanicalVentilation: { kind: 'boolean', default: false },
  },
});
