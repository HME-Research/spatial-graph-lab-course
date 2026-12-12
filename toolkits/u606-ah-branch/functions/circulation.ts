import { defineFunction } from '@student-api';

// Starting values for a new circulation space.
export default defineFunction({
  id: 'circulation',
  label: 'Circulation space',
  colour: '#9b9a8f',
  facade: { windowFraction: 0.1 },
  custom: {
    occupancy: { kind: 'number', min: 0, default: 0 },
    width: { kind: 'number', min: 0, default: 3 },
    length: { kind: 'number', min: 0, default: 3 },
    allowsAirflow: { kind: 'boolean', default: true },
  },
});
