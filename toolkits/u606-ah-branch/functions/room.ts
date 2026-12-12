import { defineFunction } from '@student-api';
import { startingWindows } from '../lib/openings';

// Starting values for a new habitable room.
export default defineFunction({
  id: 'room',
  label: 'Habitable room',
  colour: '#4f7cc0',
  facade: { windowFraction: 0.35 },
  custom: {
    windowWalls: { kind: 'text', default: startingWindows },
    occupancy: { kind: 'number', min: 0, default: 2 },
  },
});
