import { defineFunction } from '@student-api';

// Starting values for a new habitable room.
export default defineFunction({
  id: 'room',
  label: 'Habitable room',
  colour: '#4f7cc0',
  facade: { windowFraction: 0.35 },
  custom: {
    occupancy: { kind: 'number', min: 0, default: 2 },
    openableWindows: { kind: 'number', min: 0, default: 0 },
    windowOrientations: { kind: 'text', default: '' },
  },
});
