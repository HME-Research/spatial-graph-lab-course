import { defineFunction } from '@student-api';
import { startingWindows } from '../lib/openings';

// Starting values for a new hallway.
export default defineFunction({
  id: 'circulation',
  label: 'Hallway',
  colour: '#9b9a8f',
  facade: { windowFraction: 0.1 },
  custom: {
    windowWalls: { kind: 'text', default: startingWindows },
    occupancy: { kind: 'number', min: 0, default: 0 },
    width: { kind: 'number', min: 0, default: 3 },
    length: { kind: 'number', min: 0, default: 3 },
    allowsAirflow: { kind: 'boolean', default: true },
  },
});
