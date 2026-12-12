import { defineFunction } from '@student-api';

// Starting values for a new bathroom.
export default defineFunction({
  id: 'bathroom',
  label: 'Bathroom',
  colour: '#5f999d',
  facade: { windowFraction: 0.15 },
  custom: {
    hasOpenableWindow: { kind: 'boolean', default: false },
    windowOrientation: { kind: 'enum', values: ['Unknown', 'N', 'E', 'S', 'W'], default: 'Unknown' },
    mechanicalVentilation: { kind: 'boolean', default: false },
  },
});
