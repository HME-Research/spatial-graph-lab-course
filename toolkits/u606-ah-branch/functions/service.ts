import { defineFunction } from '@student-api';

// Starting values for a new service space.
export default defineFunction({
  id: 'service',
  label: 'Service space',
  colour: '#887599',
  facade: { windowFraction: 0.1 },
  custom: {
    openableWindows: { kind: 'number', min: 0, default: 0 },
    windowOrientations: { kind: 'text', default: '' },
  },
});
