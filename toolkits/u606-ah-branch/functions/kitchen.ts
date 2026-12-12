import { defineFunction } from '@student-api';

// Starting values for a new kitchen.
export default defineFunction({
  id: 'kitchen',
  label: 'Kitchen',
  colour: '#cb873f',
  facade: { windowFraction: 0.25 },
  custom: {
    openableWindows: { kind: 'number', min: 0, default: 0 },
    windowOrientations: { kind: 'text', default: '' },
    mechanicalVentilation: { kind: 'boolean', default: false },
  },
});
